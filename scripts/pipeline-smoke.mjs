import "./env.mjs";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { testDatabase, identity, input, wav, png } from "../tests/helpers.mjs";
import { runJob } from "../src/server/pipeline.mjs";
import { renderVideo } from "../src/server/render.mjs";
import { MediaStorage } from "../src/server/storage.mjs";
import { serveMedia } from "../src/server/media.mjs";

// Isolated database and local assets; no real users, credits, or paid providers.
process.env.MEDIA_STORAGE = "local";
const { db, repository } = await testDatabase();
const storage = new MediaStorage(".data/verification/pipeline");
try {
  const owner = await repository.account(identity("fixture-owner"));
  const other = await repository.account(identity("fixture-other"));
  const requestKey = randomUUID();
  const queued = await repository.enqueue(owner.id, requestKey, input);
  assert.equal((await repository.enqueue(owner.id, requestKey, input)).id, queued.id);
  const params = { jobId: queued.id, file: "video.mp4" };
  const request = headers => new Request(`http://localhost/api/media/${queued.id}/video.mp4`, { headers });
  const download = (account = owner, headers) => serveMedia(request(headers), params, account, { repository, storage });
  await assert.rejects(download(), { status: 404 });
  let prediction = 0;
  const providers = {
    script: async () => [{ ContentText: "Hello.", imagePrompt: "First scene" }, { ContentText: "World.", imagePrompt: "Second scene" }],
    audio: async () => wav(0.5),
    submitCaption: async () => ({ id: "fixture-transcript" }),
    caption: async () => ({ status: "completed", words: [{ text: "Hello", start: 0, end: 450 }, { text: "World", start: 500, end: 1000 }] }),
    submitImage: async () => ({ id: `fixture-${prediction++}` }),
    image: async () => ({ status: "succeeded", output: "fixture" }),
    imageBytes: async () => png,
  };
  const videoId = await runJob(await repository.claim(), { repository, providers, storage, render: renderVideo });
  const job = await repository.job(owner.id, queued.id);
  assert.equal(job.status, "completed");
  assert.equal(job.result.videoId, videoId);
  assert.equal((await repository.account(identity(owner.id))).credits, 20);
  assert.equal((await repository.listVideos(owner.id)).length, 1);
  assert.equal((await repository.listVideos(other.id)).length, 0);
  const video = await repository.video(owner.id, videoId);
  assert.deepEqual(video.sceneTimings, [{ start: 0, end: 0.5 }, { start: 0.5, end: 1 }]);
  await assert.rejects(download(other), { status: 404 });
  const response = await download();
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("content-type"), "video/mp4");
  assert.equal(response.headers.get("cache-control"), "private, no-store");
  assert.match(response.headers.get("content-disposition"), /attachment/);
  const bytes = Buffer.from(await response.arrayBuffer());
  assert.equal(bytes.subarray(4, 8).toString(), "ftyp");
  assert.deepEqual(bytes, await storage.read(`${queued.id}/video.mp4`));
  const partial = await download(owner, { range: "bytes=0-31" });
  assert.equal(partial.status, 206);
  assert.equal(partial.headers.get("content-range"), `bytes 0-31/${bytes.length}`);
  assert.deepEqual(Buffer.from(await partial.arrayBuffer()), bytes.subarray(0, 32));
  assert.equal((await download(owner, { range: `bytes=${bytes.length}-` })).status, 416);
  assert.equal((await download(owner, { range: "bytes=bad" })).status, 416);
  for (const file of ["audio.wav", "image-0.png", "image-1.png"]) {
    const asset = await serveMedia(request(), { ...params, file }, owner, { repository, storage });
    assert.equal(asset.status, 200);
    assert.ok((await asset.arrayBuffer()).byteLength > 0);
  }
  await mkdir(".data/verification", { recursive: true });
  await writeFile(".data/verification/pipeline.mp4", bytes);
  console.log(JSON.stringify({ passed: true, queued: true, completed: true, credits: 20, scenes: 2, bytes: bytes.length,
    ownerDownload: 200, otherOwner: 404, partialDownload: 206, invalidRange: 416, output: ".data/verification/pipeline.mp4" }));
} finally { await db.close(); }
