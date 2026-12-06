import test from "node:test";
import assert from "node:assert/strict";
import { assertRequestOrigin, readJson } from "../src/server/request-security.mjs";
import { Providers } from "../src/server/providers.mjs";

const app = "https://studio.example.test";
const mutation = (headers = {}) => new Request(app + "/api/jobs/example", { method: "POST", headers });

test("cookie-authenticated mutations reject absent, opaque, foreign and same-site sibling origins", () => {
  for (const headers of [
    {}, { origin: "null" }, { origin: "https://attacker.test" },
    { origin: "https://sibling.example.test", "sec-fetch-site": "same-site" },
    { origin: app, "sec-fetch-site": "cross-site" },
    { origin: app + ".attacker.test" },
  ]) assert.throws(() => assertRequestOrigin(mutation(headers), app), { status: 403 });
  assert.doesNotThrow(() => assertRequestOrigin(mutation({ origin: app, "sec-fetch-site": "same-origin" }), app));
  assert.doesNotThrow(() => assertRequestOrigin(mutation({ origin: app }), app));
  assert.doesNotThrow(() => assertRequestOrigin(new Request(app + "/api/jobs"), app));
  // A proxy's internal address is not the source of truth when APP_ORIGIN is set.
  assert.doesNotThrow(() => assertRequestOrigin(new Request("http://internal:3000/api/jobs", {
    method: "POST", headers: { origin: app },
  }), app));
});

test("JSON parsing rejects spoofed media types, malformed data and streamed bodies beyond 8 KiB", async () => {
  const request = (body, type = "application/json") => new Request(app, {
    method: "POST", headers: { "content-type": type }, body,
  });
  assert.deepEqual(await readJson(request('{"topic":"hello"}', "application/json; charset=utf-8")), { topic: "hello" });
  for (const type of ["text/plain", "application/jsonp", "text/plain; application/json"]) {
    await assert.rejects(readJson(request("{}", type)), { status: 415 });
  }
  await assert.rejects(readJson(request("{")), { status: 400 });
  let canceled = false;
  const stream = new ReadableStream({
    pull(controller) { controller.enqueue(new Uint8Array(4096)); },
    cancel() { canceled = true; },
  });
  await assert.rejects(readJson(new Request(app, {
    method: "POST", headers: { "content-type": "application/json", "content-length": "1" },
    body: stream, duplex: "half",
  })), { status: 413 });
  assert.equal(canceled, true);
});

test("Replicate downloads reject private and lookalike hosts before making network requests", async () => {
  const provider = new Providers();
  for (const url of [
    "http://127.0.0.1/private", "https://169.254.169.254/latest/meta-data",
    "https://replicate.delivery.attacker.test/image.png", "file:///etc/passwd",
  ]) await assert.rejects(provider.imageBytes(url), /Unexpected image output host/);
});
