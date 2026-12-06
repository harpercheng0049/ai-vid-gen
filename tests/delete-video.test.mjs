import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdtemp, readFile, rmdir } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { testDatabase, identity, input } from "./helpers.mjs";
import { deleteVideo } from "../src/server/delete-video.mjs";
import { MediaStorage } from "../src/server/storage.mjs";
import { serveMedia } from "../src/server/media.mjs";
import { assertRequestOrigin } from "../src/server/request-security.mjs";

test("delete is owner-only, revokes media, preserves credits/quotas and cannot resurrect a completed job", async t => {
  const { db, pool, repository: r } = await testDatabase();
  t.after(() => db.close());
  await r.account(identity("alice")); await r.account(identity("bob"));
  const requestKey = randomUUID();
  await r.enqueue("alice", requestKey, input);
  const job = await r.claim();
  const video = { script: [], audioFileUrl: `/api/media/${job.id}/audio.wav`, captions: [], imageList: [], durationSeconds: 1, sceneTimings: [] };
  const id = await r.complete(job, video);
  const cleaned = [];
  const storage = { deleteJob: async key => cleaned.push(key) };
  await assert.rejects(deleteVideo("bob", id, { repository: r, storage }), { status: 404 });
  assert.deepEqual(cleaned, []);
  assert.equal((await r.video("alice", id)).id, id);
  assert.deepEqual(await deleteVideo("alice", id, { repository: r, storage }), { id, cleanupPending: false });
  assert.deepEqual(cleaned, [job.id]);
  assert.deepEqual(await r.listVideos("alice"), []);
  assert.equal(await r.latestJob("alice"), null);
  await assert.rejects(r.video("alice", id), { status: 404 });
  await assert.rejects(deleteVideo("alice", id, { repository: r, storage }), { status: 404 });
  assert.equal(cleaned.length, 1);
  const inaccessibleStorage = { size() { throw new Error("Must not read deleted media"); } };
  await assert.rejects(serveMedia(new Request("http://local.test/file"), { jobId: job.id, file: "audio.wav" }, { id: "alice" },
    { repository: r, storage: inaccessibleStorage }), { status: 404 });
  assert.equal((await r.account(identity("alice"))).credits, 20);
  assert.equal((await pool.query("SELECT count(*)::int AS count FROM job_attempts WHERE user_id='alice'")).rows[0].count, 1);
  assert.equal((await r.enqueue("alice", requestKey, input)).result.deleted, true);
  assert.equal(await r.claimForUser("alice", job.id), undefined);
  await assert.rejects(r.complete(job, video), { status: 409 });
});

test("cleanup failure is reported after deletion; legacy URLs never become storage deletion targets", async t => {
  const { db, pool, repository: r } = await testDatabase();
  t.after(() => db.close());
  await r.account(identity("alice"));
  await r.enqueue("alice", randomUUID(), input);
  const job = await r.claim();
  const id = await r.complete(job, { script: [], audioFileUrl: "unused", captions: [], imageList: [], durationSeconds: 1, sceneTimings: [] });
  assert.deepEqual(await deleteVideo("alice", id, { repository: r, storage: { deleteJob() { throw new Error("Unavailable"); } } }), { id, cleanupPending: true });
  assert.equal((await r.job("alice", job.id)).result.deleted, true);
  const legacy = (await pool.query('INSERT INTO "videoData"(script,"audioFileUrl",captions,"createdBy","ownerId") VALUES($1,$2,$3,$4::text,$4::text) RETURNING id',
    ["[]", "https://external.test/other-user.mp3", "[]", "alice"])).rows[0];
  let called = false;
  assert.deepEqual(await deleteVideo("alice", legacy.id, { repository: r, storage: { deleteJob() { called = true; } } }), { id: legacy.id, cleanupPending: false });
  assert.equal(called, false);
});

test("storage cleanup confines deletion to a job's generated files and is safe to repeat", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "video-delete-"));
  class LocalStorage extends MediaStorage { get cloud() { return false; } }
  const storage = new LocalStorage(root);
  const first = randomUUID(), second = randomUUID();
  try {
    await storage.write(`${first}/audio.wav`, Buffer.from("first"), "audio/wav");
    await storage.write(`${second}/audio.wav`, Buffer.from("second"), "audio/wav");
    await storage.deleteJob(first);
    await storage.deleteJob(first);
    await assert.rejects(readFile(path.join(root, first, "audio.wav")), { code: "ENOENT" });
    assert.equal((await storage.read(`${second}/audio.wav`)).toString(), "second");
    for (const id of ["../", `${first}/..`, "", "https://external.test/file"]) await assert.rejects(storage.deleteJob(id), { status: 400 });
  } finally {
    await storage.deleteJob(first); await storage.deleteJob(second);
    // Only remove known empty fixture directories; no recursive deletion.
    await rmdir(path.join(root, first)); await rmdir(path.join(root, second)); await rmdir(root);
  }
  const deleted = [];
  class CloudStorage extends MediaStorage {
    get cloud() { return true; }
    async bucket() { return { file: key => ({ delete: async options => deleted.push({ key, options }) }) }; }
  }
  await new CloudStorage().deleteJob(first);
  assert.equal(deleted.length, 20);
  assert.ok(deleted.every(({ key, options }) => key.startsWith(`${first}/`) && options.ignoreNotFound));
});

test("DELETE requires a same-origin request", () => {
  const url = "https://studio.example.test/api/videos/1";
  for (const origin of [null, "null", "https://attacker.test"]) {
    assert.throws(() => assertRequestOrigin(new Request(url, { method: "DELETE", headers: origin ? { origin } : {} })), { status: 403 });
  }
  assert.doesNotThrow(() => assertRequestOrigin(new Request(url, { method: "DELETE", headers: { origin: "https://studio.example.test" } })));
});
