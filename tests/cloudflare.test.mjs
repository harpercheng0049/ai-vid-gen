import test from "node:test";
import assert from "node:assert/strict";
import { generateCloudflareImage, imageFormat } from "../src/server/cloudflare-images.mjs";
import { publicError } from "../src/server/errors.mjs";

const env = { CLOUDFLARE_ACCOUNT_ID: "a".repeat(32), CLOUDFLARE_API_TOKEN: "private-token" };
const jpeg = Buffer.from("ffd8ffe00000ffd9", "hex");
const response = image => Response.json({ success: true, result: { image } });

test("Cloudflare sends bounded FLUX requests and validates JPEG output", async () => {
  let calls = 0;
  const bytes = await generateCloudflareImage("A small robot on the moon", { env, fetchImpl: async (url, options) => {
    calls++;
    assert.equal(url, `https://api.cloudflare.com/client/v4/accounts/${env.CLOUDFLARE_ACCOUNT_ID}/ai/run/@cf/black-forest-labs/flux-1-schnell`);
    assert.equal(options.headers.Authorization, "Bearer private-token");
    assert.deepEqual(JSON.parse(options.body), { prompt: "A small robot on the moon", steps: 4 });
    assert.equal(options.redirect, "error");
    assert.ok(options.signal instanceof AbortSignal);
    return response(jpeg.toString("base64"));
  } });
  assert.equal(calls, 1);
  assert.deepEqual(bytes, jpeg);
  assert.deepEqual(imageFormat(bytes), { extension: "jpg", contentType: "image/jpeg" });
  await assert.rejects(generateCloudflareImage("x".repeat(2049), { env, fetchImpl: () => assert.fail("Must not send oversized prompt") }));
  await assert.rejects(generateCloudflareImage("Moon", { env: {}, fetchImpl: () => assert.fail("Must not send without credentials") }), { status: 503 });
});

test("Cloudflare quota, permission, malformed data and network failures never leak secrets or retry", async () => {
  for (const status of [401, 402, 403, 429, 500]) {
    let calls = 0;
    await assert.rejects(generateCloudflareImage("Moon", { env, fetchImpl: async () => {
      calls++; return new Response("private-token private-prompt", { status });
    } }), error => {
      assert.equal(error.providerStatus, status);
      assert.doesNotMatch(JSON.stringify(publicError(error)), /private-token|private-prompt/);
      if (status === 429) assert.match(error.message, /quota or rate limit/);
      return true;
    });
    assert.equal(calls, 1);
  }
  for (const invalid of [null, "bad!", Buffer.from("not an image").toString("base64"), jpeg.subarray(0, -2).toString("base64")]) {
    await assert.rejects(generateCloudflareImage("Moon", { env, fetchImpl: async () => response(invalid) }), { status: 502 });
  }
  await assert.rejects(generateCloudflareImage("Moon", { env, fetchImpl: async () => { throw new Error("private-token"); } }), error => {
    assert.doesNotMatch(error.message, /private-token/); return true;
  });
});
