import { FPS, WIDTH, HEIGHT, getDurationFrames } from "./video-contract.mjs";

// Only saved, same-origin media is exported. Legacy third-party URLs remain
// previewable but are not fetched through a new proxy or sent any credentials.
export function canExportVideo(video) {
  const paths = [video?.audioFileUrl, ...(video?.imageList ?? [])];
  return !!video?.imageList?.length && paths.every(value =>
    typeof value === "string" && /^\/api\/media\/[a-f0-9-]{36}\/(audio\.wav|image-[0-5]\.(png|jpg))$/.test(value));
}

export async function exportVideo(video, component, { signal, onProgress } = {}) {
  if (!canExportVideo(video)) throw new Error("This older film uses external assets. Create a new film to export in your browser.");
  const { canRenderMediaOnWeb, renderMediaOnWeb } = await import("@remotion/web-renderer");
  const options = { width: WIDTH, height: HEIGHT, container: "mp4", videoCodec: "h264", audioCodec: "aac" };
  const support = await canRenderMediaOnWeb(options);
  if (!support.canRender) throw new Error("This browser cannot export MP4 with audio. Try an up-to-date desktop Chrome or Edge.");
  const urls = [];
  try {
    const load = async path => {
      const response = await fetch(path, { signal, credentials: "same-origin", cache: "no-store" });
      if (!response.ok) throw new Error("Could not load your film's media. Sign in again and retry.");
      const url = URL.createObjectURL(await response.blob());
      urls.push(url);
      return url;
    };
    // Sequential loading lets cleanup finish before any object URL escapes on failure.
    const inputProps = { ...video, audioFileUrl: await load(video.audioFileUrl), imageList: [] };
    for (const image of video.imageList) inputProps.imageList.push(await load(image));
    const result = await renderMediaOnWeb({
      composition: { component, id: "ShortVideo", width: WIDTH, height: HEIGHT, fps: FPS, durationInFrames: getDurationFrames(video) },
      inputProps, container: "mp4", videoCodec: "h264", audioCodec: "aac", signal,
      onProgress: value => onProgress?.(Math.round(value.progress * 100)),
      pageResponsiveness: "high", logLevel: "error",
    });
    return await result.getBlob();
  } finally { urls.forEach(url => URL.revokeObjectURL(url)); }
}
