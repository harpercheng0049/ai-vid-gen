import "server-only";
import { requestIdSchema } from "../lib/video-contract.mjs";
import { AppError } from "./errors.mjs";
import { Readable } from "node:stream";

// account must come from the authenticated endpoint, never request input.
export async function serveMedia(request, params, account, { repository, storage }) {
  const { jobId, file } = params;
  requestIdSchema.parse(jobId);
  if (!/^(audio\.wav|image-[0-5]\.(png|jpg)|video\.mp4)$/.test(file)) throw new AppError(404, "Media not found.");
  const job = await repository.job(account.id, jobId);
  if (job.status !== "completed" || job.result?.deleted) throw new AppError(404, "Media is not ready.");
  const key = `${jobId}/${file}`;
  let bytes, size;
  try {
    if (storage.size && storage.stream) size = await storage.size(key);
    else { bytes = await storage.read(key); size = bytes.length; }
    if (!Number.isSafeInteger(size) || size <= 0) throw new Error("Invalid media size.");
  }
  catch { throw new AppError(404, "Media not found."); }
  const headers = { "Content-Type": file.endsWith("mp4") ? "video/mp4" : file.endsWith("wav") ? "audio/wav" : file.endsWith("jpg") ? "image/jpeg" : "image/png",
    "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff", "Accept-Ranges": "bytes" };
  if (file === "video.mp4") headers["Content-Disposition"] = 'attachment; filename="ai-video.mp4"';
  const body = async (start = 0, end = size - 1) => {
    if (bytes) return new Uint8Array(bytes.subarray(start, end + 1));
    const stream = await storage.stream(key, { start, end });
    const abort = () => stream.destroy();
    request.signal.addEventListener("abort", abort, { once: true });
    stream.once("close", () => request.signal.removeEventListener("abort", abort));
    if (request.signal.aborted) abort();
    return Readable.toWeb(stream);
  };
  const range = request.headers.get("range");
  if (range) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(range);
    const suffix = match && !match[1] ? Number(match[2]) : null;
    const start = suffix !== null ? Math.max(0, size - suffix) : match ? Number(match[1]) : NaN;
    const end = suffix !== null || !match?.[2] ? size - 1 : Math.min(Number(match[2]), size - 1);
    if (!match || (!match[1] && !match[2]) || !Number.isSafeInteger(start) || !Number.isSafeInteger(end) ||
        (suffix !== null && (!Number.isSafeInteger(suffix) || suffix <= 0)) || start > end || start >= size) {
      return new Response(null, { status: 416, headers: { ...headers, "Content-Range": `bytes */${size}` } });
    }
    return new Response(await body(start, end), { status: 206, headers: { ...headers, "Content-Range": `bytes ${start}-${end}/${size}`, "Content-Length": String(end - start + 1) } });
  }
  return new Response(await body(), { headers: { ...headers, "Content-Length": String(size) } });
}
