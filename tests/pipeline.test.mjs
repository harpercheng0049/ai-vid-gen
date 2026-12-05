import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { runJob, mapLimited } from "../src/server/pipeline.mjs";
import { testDatabase, identity, input, wav, png } from "./helpers.mjs";
import { serveMedia } from "../src/server/media.mjs";
import { AppError } from "../src/server/errors.mjs";

test("failed image resumes saved steps, refunds once, and finishes with a downloadable video", async t => {
  const { db, repository } = await testDatabase();
  t.after(() => db.close());
  await repository.account(identity("alice"));
  const queued = await repository.enqueue("alice", randomUUID(), input);
  const files = new Map();
  const storage = { write: async (key, bytes) => { files.set(key, bytes); }, read: async key => files.get(key) };
  const calls = { script: 0, audio: 0, caption: 0, images: 0, render: 0 };
  let failImage = true;
  const providers = {
    script: async () => { calls.script++; return [{ ContentText: "Hello world.", imagePrompt: "Moon" }, { ContentText: "A second scene.", imagePrompt: "Stars" }]; },
    audio: async () => { calls.audio++; return wav(0.5); },
    submitCaption: async () => { calls.caption++; return { id: "transcript" }; },
    caption: async () => ({ status: "completed", words: [{ text: "Hello", start: 0, end: 300 }] }),
    submitImage: async prompt => {
      assert.match(prompt, /Stylized 3D animated feature-film artwork/);
      assert.match(prompt, /Scene: (Moon|Stars)/);
      return { id: `prediction-${calls.images++}` };
    },
    image: async id => ({ status: failImage && id === "prediction-1" ? "failed" : "succeeded", output: "image" }),
    imageBytes: async () => png,
  };
  const render = async props => { calls.render++; assert.equal(props.sceneTimings[1].start, 0.5); return Buffer.from("MP4 fixture"); };
  await assert.rejects(runJob(await repository.claim(), { repository, providers, storage, render }));
  assert.equal((await repository.account(identity("alice"))).credits, 30);
  failImage = false;
  await repository.retry("alice", queued.id);
  const videoId = await runJob(await repository.claim(), { repository, providers, storage, render });
  assert.deepEqual(calls, { script: 1, audio: 2, caption: 1, images: 3, render: 1 });
  assert.equal((await repository.job("alice", queued.id)).status, "completed");
  assert.equal((await repository.account(identity("alice"))).credits, 20);
  assert.match((await repository.video("alice", videoId)).exportPath, /video\.mp4$/);
  assert.ok(files.has(`${queued.id}/video.mp4`));
});

test("image concurrency is bounded and in-flight work settles before failure", async () => {
  let running = 0, peak = 0;
  await assert.rejects(mapLimited([0, 1, 2, 3, 4], 2, async i => {
    running++; peak = Math.max(peak, running);
    await new Promise(resolve => setTimeout(resolve, 10));
    running--;
    if (i === 1) throw new Error("fail");
  }));
  assert.equal(peak, 2); assert.equal(running, 0);
});

test("Cloudflare migration reuses saved stages, refunds quota failure, resumes JPEG assets and preserves owner access", async t => {
  const { db, repository } = await testDatabase();
  t.after(() => db.close());
  const owner = await repository.account(identity("cf-owner"));
  const other = await repository.account(identity("cf-other"));
  const queued = await repository.enqueue(owner.id, randomUUID(), input);
  const job = await repository.claim();
  const files = new Map([[`${job.id}/audio.wav`, wav(1)]]);
  const storage = { write: async (key, bytes) => files.set(key, bytes), read: async key => files.get(key) };
  const state = { script: [{ imagePrompt: "Moon", ContentText: "Hello." }, { imagePrompt: "Stars", ContentText: "World." }],
    audioScenes: ["saved-first", "saved-second"], audio: { key: `${job.id}/audio.wav`, durationSeconds: 1, sceneTimings: [{ start: 0, end: 0.5 }, { start: 0.5, end: 1 }] },
    captions: [{ text: "Hello", start: 0, end: 300 }], predictions: ["old-replicate-id", "another-old-id"] };
  await repository.checkpoint(job, "images", state);
  job.result = state;
  let quotaFailure = true;
  const calls = [];
  const jpeg = Buffer.from("ffd8ffe00000ffd9", "hex");
  const providers = { imageProvider: "cloudflare", generateImage: async prompt => {
    assert.match(prompt, /Stylized 3D animated feature-film artwork/);
    calls.push(prompt);
    if (prompt.includes("Scene: Stars") && quotaFailure) throw new AppError(502, "Cloudflare quota reached");
    return jpeg;
  } };
  const render = async props => {
    assert.ok(props.imageList.every(url => url.startsWith("data:image/jpeg;base64,")));
    return Buffer.from("MP4 fixture");
  };
  await assert.rejects(runJob(job, { repository, providers, storage, render }), /quota/);
  assert.equal((await repository.account(identity(owner.id))).credits, 30);
  assert.equal((await repository.job(owner.id, job.id)).result.images[0], `${job.id}/image-0.jpg`);
  quotaFailure = false;
  await repository.retry(owner.id, queued.id);
  const id = await runJob(await repository.claim(), { repository, providers, storage, render });
  assert.equal(calls.length, 3);
  assert.match(calls[0], /Scene: Moon/);
  assert.match(calls[1], /Scene: Stars/);
  assert.equal(calls[1], calls[2]);
  assert.equal((await repository.account(identity(owner.id))).credits, 20);
  const video = await repository.video(owner.id, id);
  assert.ok(video.imageList.every(url => url.endsWith(".jpg")));
  const params = { jobId: job.id, file: "image-0.jpg" };
  const request = new Request("http://localhost/api/media/test");
  const response = await serveMedia(request, params, owner, { repository, storage });
  assert.equal(response.headers.get("content-type"), "image/jpeg");
  assert.deepEqual(Buffer.from(await response.arrayBuffer()), jpeg);
  await assert.rejects(serveMedia(request, params, other, { repository, storage }), { status: 404 });
});
