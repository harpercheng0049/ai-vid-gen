import test from "node:test";
import assert from "node:assert/strict";
import { Readable } from "node:stream";
import { serveMedia } from "../src/server/media.mjs";
import { canExportVideo } from "../src/lib/export-video.mjs";

const jobId = "00000000-0000-4000-8000-000000000000";
const account = { id: "owner" };
test("large media streams without full buffering; ranges and ownership are enforced before opening", async () => {
  const bytes = Buffer.alloc(6 * 1024 * 1024, 1);
  let opened = 0;
  const dependencies = {
    repository: { job: async user => { if (user !== "owner") throw Object.assign(new Error(), { status: 404 }); return { status: "completed" }; } },
    storage: { size: async () => bytes.length, read: () => assert.fail("Must stream, not buffer"),
      stream: async (_key, { start, end }) => { opened++; return Readable.from([bytes.subarray(start, end + 1)]); } },
  };
  const params = { jobId, file: "video.mp4" };
  const read = range => serveMedia(new Request("http://localhost/media", { headers: range ? { Range: range } : {} }), params, account, dependencies);
  await assert.rejects(serveMedia(new Request("http://localhost/media"), params, { id: "other" }, dependencies), { status: 404 });
  assert.equal(opened, 0);
  const whole = await read();
  assert.equal(whole.status, 200);
  assert.equal((await whole.arrayBuffer()).byteLength, bytes.length);
  for (const [range, length] of [["bytes=5-10", 6], ["bytes=-8", 8], [`bytes=${bytes.length - 4}-`, 4]]) {
    const response = await read(range);
    assert.equal(response.status, 206);
    assert.equal((await response.arrayBuffer()).byteLength, length);
  }
  for (const range of ["bytes=8-5", "bytes=-", "bytes=-0", "bytes=999999999-", "bytes=0-1,3-4"]) assert.equal((await read(range)).status, 416);
  assert.equal(opened, 4);
});

test("browser export accepts only app-owned media paths, not external or lookalike origins", () => {
  const video = { audioFileUrl: `/api/media/${jobId}/audio.wav`, imageList: [`/api/media/${jobId}/image-0.jpg`] };
  assert.equal(canExportVideo(video), true);
  for (const path of ["https://evil.test/image.jpg", "//evil.test/image.jpg", `/api/media/${jobId}/../secret`, `/api/media/${jobId}/image-0.jpg?redirect=evil`]) {
    assert.equal(canExportVideo({ ...video, imageList: [path] }), false);
  }
});
