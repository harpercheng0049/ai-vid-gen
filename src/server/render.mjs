import "server-only";
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import { mkdir, readFile, unlink } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";

let bundled;
export async function renderVideo(inputProps, id) {
  bundled ??= bundle({ entryPoint: path.resolve("remotion/index.jsx"), publicDir: null })
    .catch(error => { bundled = null; throw error; });
  const serveUrl = await bundled;
  const composition = await selectComposition({ serveUrl, id: "ShortVideo", inputProps });
  const directory = path.resolve(".data/render");
  await mkdir(directory, { recursive: true });
  const outputLocation = path.join(directory, `${id}-${randomUUID()}.mp4`);
  try {
    await renderMedia({ serveUrl, composition, inputProps, codec: "h264", audioCodec: "aac",
      pixelFormat: "yuv420p", outputLocation, concurrency: 2, timeoutInMilliseconds: 120000 });
    return await readFile(outputLocation);
  } finally { await unlink(outputLocation).catch(() => {}); }
}
