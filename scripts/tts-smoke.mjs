import "./env.mjs";
import { mkdir, writeFile } from "node:fs/promises";
import { Providers } from "../src/server/providers.mjs";
import { parseWav } from "../src/server/wav.mjs";

// Live smoke test: one short synthesis request, no video export or ffmpeg.
const providers = new Providers();
let stage = "listVoices";
try {
  const [voices] = await providers.tts().listVoices({ languageCode: "en-US" }, { timeout: 15000 });
  if (!voices.voices?.length) throw new Error("No voices returned.");
  console.log(JSON.stringify({ stage, ok: true, voiceCount: voices.voices.length }));
  stage = "synthesizeSpeech";
  const bytes = await providers.audio("Hello! Your video narration is working.");
  const { seconds, format } = parseWav(bytes);
  if (seconds <= 0) throw new Error("Empty audio.");
  await mkdir(".data/verification", { recursive: true });
  await writeFile(".data/verification/tts-check.wav", bytes);
  console.log(JSON.stringify({ stage, ok: true, bytes: bytes.length,
    durationSeconds: seconds, sampleRate: format.readUInt32LE(4),
    output: ".data/verification/tts-check.wav" }));
} catch (error) {
  console.error(JSON.stringify({ stage, ok: false, type: error.name, code: error.code ?? error.status }));
  process.exitCode = 1;
} finally { await providers.clients.tts?.close(); }
