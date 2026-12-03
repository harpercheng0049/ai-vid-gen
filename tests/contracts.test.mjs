import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { createVideoSchema, getDurationFrames, getSceneFrames, scriptSchema } from "../src/lib/video-contract.mjs";
import { scriptRequest, transcriptWords, Providers, ttsOptions } from "../src/server/providers.mjs";
import { safeStoragePath } from "../src/server/storage.mjs";
import { publicError } from "../src/server/errors.mjs";
import { parseWav, joinWav } from "../src/server/wav.mjs";
import { input, wav } from "./helpers.mjs";

test("strict request contracts reject unbounded requests and client-supplied ownership", () => {
  assert.deepEqual(createVideoSchema.parse(input), input);
  for (const invalid of [{ ...input, duration: 999 }, { ...input, userId: "victim" }, { ...input, topic: "x".repeat(501) }]) assert.throws(() => createVideoSchema.parse(invalid));
  assert.throws(() => scriptSchema.parse([]));
  assert.throws(() => scriptSchema.parse([{ imagePrompt: "hello", ContentText: "" }]));
  const request = scriptRequest(input, "test-model");
  assert.equal(request.config.responseMimeType, "application/json");
  assert.equal(request.config.responseJsonSchema.items.additionalProperties, false);
  assert.equal("history" in request, false);
});
test("provider errors do not become successful empty captions or leak credentials", async () => {
  assert.throws(() => transcriptWords({ status: "error", error: "private provider detail" }), { status: 502 });
  assert.throws(() => transcriptWords({ status: "completed", words: [] }));
  assert.equal(transcriptWords({ status: "processing" }), null);
  assert.deepEqual(publicError(new Error("postgres://secret")), { status: 500, error: "The request failed. Please try again later." });
  const provider = new Providers({ tts: { synthesizeSpeech: async () => { throw Object.assign(new Error("secret"), { code: 7 }); } } });
  await assert.rejects(provider.audio("hello"), { status: 503 });
  assert.deepEqual(ttsOptions({}), {});
});
test("Gemini calls are independent and AssemblyAI uses explicit REST model selection", async t => {
  const oldModel = process.env.GEMINI_MODEL;
  process.env.GEMINI_MODEL = "test-model";
  t.after(() => { if (oldModel === undefined) delete process.env.GEMINI_MODEL; else process.env.GEMINI_MODEL = oldModel; });
  const calls = [];
  const provider = new Providers({ gemini: { models: { generateContent: async request => {
    calls.push(request); return { text: JSON.stringify([{ imagePrompt: "A moon scene", ContentText: "Hello." }]) };
  } } }, assembly: { files: { upload: async () => "https://cdn.assemblyai.com/audio" }, transcripts: { submit: async params => params } } });
  await provider.script(input);
  await provider.script({ ...input, topic: "A different topic" });
  assert.equal(calls.length, 2);
  assert.ok(!calls[1].contents.includes(input.topic));
  const params = await provider.submitCaption(Buffer.from("audio"));
  assert.equal(params.audio_url, "https://cdn.assemblyai.com/audio");
  assert.ok(Array.isArray(params.speech_models));
  assert.equal("speech_model" in params, false);
});
test("media paths cannot traverse outside private storage", () => {
  for (const key of ["../secret", "C:/secret", "123/audio.wav", "a".repeat(36) + "/../../secret"]) assert.throws(() => safeStoragePath(".data/media", key));
  assert.ok(safeStoragePath(".data/media", "00000000-0000-4000-8000-000000000000/audio.wav").startsWith(path.resolve(".data/media")));
});

test("image service failures identify billing, auth, validation and rate limits without exposing SDK details", async () => {
  for (const [status, expected] of [[401, /authentication/], [402, /credit or billing/], [403, /access denied/], [422, /parameters/], [429, /rate limit/], [500, /request failed/]]) {
    const fail = async () => { throw Object.assign(new Error("Bearer private-token; private prompt"), { response: { status } }); };
    const provider = new Providers({ replicate: { predictions: { create: fail, get: fail } } });
    for (const invoke of [() => provider.submitImage("Test"), () => provider.image("test-id")]) {
      await assert.rejects(invoke(), error => {
        assert.equal(error.providerStatus, status);
        assert.match(publicError(error).error, expected);
        assert.doesNotMatch(JSON.stringify(error), /private-token|private prompt/);
        return true;
      });
    }
  }
});
test("audio-derived scene timing is continuous and integer frames cover the entire video", () => {
  const combined = joinWav([wav(0.6), wav(1.2)]);
  assert.equal(parseWav(combined.bytes).seconds, 1.8);
  assert.deepEqual(combined.sceneTimings, [{ start: 0, end: 0.6 }, { start: 0.6, end: 1.7999999999999998 }]);
  const video = { durationSeconds: combined.durationSeconds, sceneTimings: combined.sceneTimings, imageList: ["a", "b"] };
  const scenes = getSceneFrames(video);
  assert.equal(scenes[0].from, 0);
  assert.equal(scenes[0].durationInFrames, scenes[1].from);
  assert.equal(scenes[1].from + scenes[1].durationInFrames, getDurationFrames(video));
  assert.throws(() => parseWav(Buffer.from("broken")));
});
