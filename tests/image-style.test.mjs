import test from "node:test";
import assert from "node:assert/strict";
import { createVideoSchema } from "../src/lib/video-contract.mjs";
import { styledImagePrompt, visualStyleDescription } from "../src/server/image-style.mjs";
import { scriptRequest } from "../src/server/providers.mjs";
import { input } from "./helpers.mjs";

test("every selectable style reaches script and image generation within the provider prompt limit", () => {
  const expected = {
    Realistic: /Photorealistic cinematic photography/,
    Cartoon: /3D animated feature-film/,
    Comic: /comic-book illustration/,
    WaterColor: /watercolor on textured paper/,
    GTA: /urban video-game promotional illustration/,
  };
  for (const style of createVideoSchema.shape.imageStyle.options) {
    const request = scriptRequest({ ...input, imageStyle: style }, "test-model");
    assert.match(request.contents, expected[style]);
    const prompt = styledImagePrompt("A robot on the moon", style);
    assert.match(prompt, expected[style]);
    assert.ok(prompt.includes("A robot on the moon"));
    assert.ok(styledImagePrompt("x".repeat(1500), style).length <= 2048);
  }
  assert.throws(() => visualStyleDescription("unknown"));
  assert.throws(() => visualStyleDescription("toString"));
});
