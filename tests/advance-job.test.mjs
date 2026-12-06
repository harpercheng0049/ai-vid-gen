import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { advanceJob } from "../src/server/advance-job.mjs";
import { testDatabase, identity, input, wav, png } from "./helpers.mjs";

test("owner-driven requests resume saved scenes, poll once, refund failures and complete without a renderer", async t => {
  const { db, repository } = await testDatabase();
  t.after(() => db.close());
  await repository.account(identity("simple"));
  const queued = await repository.enqueue("simple", randomUUID(), input);
  const files = new Map();
  let scripts = 0, audio = 0, captions = 0, images = 0, failImage = true;
  const providers = {
    imageProvider: "cloudflare",
    script: async () => { scripts++; return [{ imagePrompt: "Moon", ContentText: "Hello" }]; },
    audio: async () => { audio++; return wav(1); },
    submitCaption: async () => ({ id: "one-transcript" }),
    caption: async () => (++captions === 1 ? { status: "processing" } : { status: "completed", words: [{ text: "Hello", start: 0, end: 900 }] }),
    generateImage: async () => { images++; if (failImage) throw new Error("private credential"); return png; },
  };
  const dependencies = { repository, providers, storage: { write: async (key, bytes) => files.set(key, bytes), read: async key => files.get(key) } };
  const next = () => advanceJob("simple", queued.id, dependencies);
  assert.equal((await next()).stage, "audio");
  assert.equal(audio, 0); // Only the script was generated in the first request.
  await next(); await next(); await next(); // narration, join, transcript submission
  assert.equal((await next()).stage, "captions");
  assert.equal(captions, 1); // Processing returns immediately; no server polling loop.
  // Returning after a long pause must accept a transcript already completed.
  await db.query("UPDATE video_jobs SET result=jsonb_set(result,'{captionStartedAt}','1') WHERE id=$1", [queued.id]);
  assert.equal((await next()).stage, "images");
  await assert.rejects(next());
  assert.equal((await repository.account(identity("simple"))).credits, 30);
  assert.doesNotMatch((await repository.job("simple", queued.id)).error, /private credential/);
  failImage = false;
  await repository.retry("simple", queued.id);
  await next();
  const done = await next();
  assert.equal(done.status, "completed");
  assert.equal((await repository.video("simple", done.result.videoId)).exportPath, null);
  assert.ok(!files.has(`${queued.id}/video.mp4`));
  assert.deepEqual([scripts, audio, images], [1, 1, 2]);
  assert.equal((await repository.account(identity("simple"))).credits, 20);
  await next(); // Repeat completed requests neither regenerate nor deduct credits.
  assert.equal(images, 2);
});

test("other users and concurrent tabs cannot advance the same job twice; expired requests can resume", async t => {
  const { db, repository } = await testDatabase();
  t.after(() => db.close());
  await repository.account(identity("owner"));
  await repository.account(identity("other"));
  const queued = await repository.enqueue("owner", randomUUID(), input);
  let calls = 0, finish, entered;
  const started = new Promise(resolve => { entered = resolve; });
  const providerWait = new Promise(resolve => { finish = resolve; });
  const dependencies = { repository, providers: { script: async () => {
    calls++; entered(); await providerWait; return [{ imagePrompt: "Moon", ContentText: "Hi" }];
  } }, storage: {} };
  await assert.rejects(advanceJob("other", queued.id, dependencies), { status: 404 });
  assert.equal(calls, 0);
  const first = advanceJob("owner", queued.id, dependencies);
  await started;
  assert.equal((await advanceJob("owner", queued.id, dependencies)).status, "running");
  assert.equal(calls, 1);
  finish(); await first;
  const stale = await repository.claimForUser("owner", queued.id);
  await db.query("UPDATE video_jobs SET lease_until=now()-interval '1 second' WHERE id=$1", [queued.id]);
  const resumed = await repository.claimForUser("owner", queued.id);
  assert.notEqual(stale.lease_token, resumed.lease_token);
  await repository.releaseStep(stale);
  assert.equal((await repository.job("owner", queued.id)).lease_token, resumed.lease_token);
  await assert.rejects(repository.checkpoint(stale, "audio", {}), { status: 409 });
});
