import "server-only";
import { requestIdSchema } from "../lib/video-contract.mjs";
import { AppError } from "./errors.mjs";

// account must come from the authenticated endpoint, never request input.
export async function serveMedia(request, params, account, { repository, storage }) {
  const { jobId, file } = params;
  requestIdSchema.parse(jobId);
  if (!/^(audio\.wav|image-[0-5]\.(png|jpg)|video\.mp4)$/.test(file)) throw new AppError(404, "Media not found.");
  const job = await repository.job(account.id, jobId);
  if (job.status !== "completed") throw new AppError(404, "Media is not ready.");
  let bytes;
  try { bytes = await storage.read(`${jobId}/${file}`); }
  catch { throw new AppError(404, "Media not found."); }
  const headers = { "Content-Type": file.endsWith("mp4") ? "video/mp4" : file.endsWith("wav") ? "audio/wav" : file.endsWith("jpg") ? "image/jpeg" : "image/png",
    "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff", "Accept-Ranges": "bytes" };
  if (file === "video.mp4") headers["Content-Disposition"] = 'attachment; filename="ai-video.mp4"';
  const range = request.headers.get("range");
  if (range) {
    const match = /^bytes=(\d+)-(\d*)$/.exec(range);
    const start = match ? Number(match[1]) : NaN;
    const end = match?.[2] ? Math.min(Number(match[2]), bytes.length - 1) : bytes.length - 1;
    if (!Number.isSafeInteger(start) || start > end || start >= bytes.length) return new Response(null, { status: 416, headers: { ...headers, "Content-Range": `bytes */${bytes.length}` } });
    return new Response(new Uint8Array(bytes.subarray(start, end + 1)), { status: 206, headers: { ...headers, "Content-Range": `bytes ${start}-${end}/${bytes.length}`, "Content-Length": String(end - start + 1) } });
  }
  return new Response(new Uint8Array(bytes), { headers: { ...headers, "Content-Length": String(bytes.length) } });
}
