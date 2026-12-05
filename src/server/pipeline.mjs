import { setTimeout as sleep } from "node:timers/promises";
import { joinWav } from "./wav.mjs";
import { transcriptWords } from "./providers.mjs";
import { mediaUrl } from "./storage.mjs";
import { AppError } from "./errors.mjs";
import { imageFormat } from "./cloudflare-images.mjs";
import { styledImagePrompt } from "./image-style.mjs";

export async function mapLimited(items, limit, fn) {
  let next = 0, failure;
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (!failure && next < items.length) {
      const i = next++;
      try { await fn(items[i], i); } catch (error) { failure ??= error; }
    }
  }));
  if (failure) throw failure;
}
export async function poll(read, done, { wait = sleep, interval = 2000, timeout = 600000, assertLease = () => {} } = {}) {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    assertLease();
    const value = await read();
    if (done(value)) return value;
    await wait(interval);
  }
  throw new AppError(504, "The provider timed out. Retry to resume this job.");
}

export async function runJob(job, { repository, providers, storage, render, assertLease = () => {}, pollOptions = {} }) {
  const state = structuredClone(job.result);
  let checkpoints = Promise.resolve();
  const save = stage => {
    checkpoints = checkpoints.then(() => { assertLease(); job.stage = stage; return repository.checkpoint(job, stage, state); });
    return checkpoints;
  };
  try {
    if (!state.script) {
      await save("script");
      state.script = await providers.script(job.input);
      await save("audio");
    }
    state.audioScenes ??= [];
    for (let i = 0; i < state.script.length; i++) {
      assertLease();
      if (state.audioScenes[i]) continue;
      const bytes = await providers.audio(state.script[i].ContentText);
      assertLease();
      const key = `${job.id}/scene-${i}.wav`;
      await storage.write(key, bytes, "audio/wav");
      state.audioScenes[i] = key;
      await save("audio");
    }
    if (!state.audio) {
      const audio = joinWav(await Promise.all(state.audioScenes.map(key => storage.read(key))));
      await storage.write(`${job.id}/audio.wav`, audio.bytes, "audio/wav");
      state.audio = { key: `${job.id}/audio.wav`, durationSeconds: audio.durationSeconds, sceneTimings: audio.sceneTimings };
      await save("captions");
    }
    if (!state.captions) {
      if (!state.transcriptId) {
        const transcript = await providers.submitCaption(await storage.read(state.audio.key));
        state.transcriptId = transcript.id;
        await save("captions");
      }
      const transcript = await poll(() => providers.caption(state.transcriptId), t => ["completed", "error"].includes(t.status), { ...pollOptions, assertLease });
      if (transcript.status === "error") {
        delete state.transcriptId;
        await save("captions");
      }
      state.captions = transcriptWords(transcript);
      await save("images");
    }
    state.images ??= [];
    state.predictions ??= [];
    await mapLimited(state.script, 2, async (scene, i) => {
      assertLease();
      if (state.images[i]) return;
      // Enforce the user's style even when a saved Gemini prompt omits it.
      const prompt = styledImagePrompt(scene.imagePrompt, job.input.imageStyle);
      let bytes;
      if (providers.imageProvider === "cloudflare") {
        // Synchronous generation: checkpoint the saved asset, never invent a polling ID.
        // Replicate IDs from an earlier failed attempt are not sent to Cloudflare.
        bytes = await providers.generateImage(prompt);
        state.predictions[i] = null;
      } else {
        if (!state.predictions[i]) {
          const prediction = await providers.submitImage(prompt);
          state.predictions[i] = prediction.id;
          await save("images");
        }
        const prediction = await poll(() => providers.image(state.predictions[i]), p => ["succeeded", "failed", "canceled"].includes(p.status), { ...pollOptions, assertLease });
        if (prediction.status !== "succeeded") {
          state.predictions[i] = null;
          await save("images");
          throw new AppError(502, "An image could not be generated. Retry to resume the remaining scenes.");
        }
        bytes = await providers.imageBytes(prediction.output);
      }
      assertLease();
      const format = imageFormat(bytes);
      const key = `${job.id}/image-${i}.${format.extension}`;
      await storage.write(key, bytes, format.contentType);
      state.images[i] = key;
      await save("images");
    });
    const video = { script: state.script, captions: state.captions,
      audioFileUrl: mediaUrl(job.id, "audio.wav"), imageList: state.images.map(key => mediaUrl(job.id, key.split("/").at(-1))),
      durationSeconds: state.audio.durationSeconds, sceneTimings: state.audio.sceneTimings,
      exportPath: mediaUrl(job.id, "video.mp4") };
    if (!state.rendered) {
      await save("render");
      const props = { ...video,
        audioFileUrl: `data:audio/wav;base64,${(await storage.read(state.audio.key)).toString("base64")}`,
        imageList: await Promise.all(state.images.map(async key => {
          const bytes = await storage.read(key);
          return `data:${imageFormat(bytes).contentType};base64,${bytes.toString("base64")}`;
        })) };
      const bytes = await render(props, job.id);
      assertLease();
      await storage.write(`${job.id}/video.mp4`, bytes, "video/mp4");
      state.rendered = true;
      await save("save");
    }
    assertLease();
    return await repository.complete(job, video);
  } catch (error) {
    await checkpoints.catch(() => {});
    // fail() uses a lease fence and refunds only the running attempt once.
    await repository.fail(job, error instanceof AppError ? error.message : "Generation failed. Please retry; completed steps will be reused.");
    throw error;
  }
}
