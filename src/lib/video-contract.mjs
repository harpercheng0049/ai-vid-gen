import { z } from "zod";

export const VIDEO_COST = 10;
export const FPS = 30;
export const WIDTH = 720;
export const HEIGHT = 1280;
export const createVideoSchema = z.object({
  topic: z.string().trim().min(3).max(500),
  imageStyle: z.enum(["Realistic", "Cartoon", "Comic", "WaterColor", "GTA"]),
  duration: z.union([z.literal(15), z.literal(30), z.literal(45)]),
}).strict();
export const requestIdSchema = z.string().uuid();
export const scriptSchema = z.array(z.object({
  imagePrompt: z.string().trim().min(5).max(1500),
  ContentText: z.string().trim().min(1).max(800),
}).strict()).min(1).max(6);
export const captionsSchema = z.array(z.object({
  text: z.string().min(1),
  start: z.number().nonnegative(),
  end: z.number().positive(),
}).passthrough().refine(word => word.end > word.start)).min(1);

export function getDurationFrames(video) {
  const seconds = video.durationSeconds || (video.captions?.at(-1)?.end || 1000) / 1000;
  return Math.max(1, Math.ceil(seconds * FPS));
}

export function getSceneFrames(video) {
  const total = getDurationFrames(video);
  const count = video.imageList?.length || 0;
  return Array.from({ length: count }, (_, i) => {
    const from = i === 0 ? 0 : video.sceneTimings?.[i]
      ? Math.round(video.sceneTimings[i].start * FPS) : Math.round(total * i / count);
    const end = i === count - 1 ? total : video.sceneTimings?.[i + 1]
      ? Math.round(video.sceneTimings[i + 1].start * FPS) : Math.round(total * (i + 1) / count);
    return { from, durationInFrames: Math.max(1, end - from) };
  });
}
