import { AppError } from "./errors.mjs";

// Cookie-authenticated mutations must come from the configured application.
// Missing / opaque origins must not silently bypass the check (including retries).
export function assertRequestOrigin(request, appOrigin = process.env.APP_ORIGIN) {
  if (["GET", "HEAD", "OPTIONS"].includes(request.method)) return;
  const expected = new URL(appOrigin || request.url).origin;
  const origin = request.headers.get("origin");
  const site = request.headers.get("sec-fetch-site");
  if (!origin || origin === "null" || origin !== expected || (site && site !== "same-origin")) {
    throw new AppError(403, "Cross-origin requests are not allowed.");
  }
}

export async function readJson(request) {
  const type = request.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  if (type !== "application/json") throw new AppError(415, "Expected JSON.");
  const reader = request.body?.getReader();
  if (!reader) throw new AppError(400, "Missing request body.");
  const chunks = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 8192) {
        await reader.cancel();
        throw new AppError(413, "Request is too large.");
      }
      chunks.push(Buffer.from(value));
    }
  } finally { reader.releaseLock(); }
  try { return JSON.parse(Buffer.concat(chunks).toString("utf8")); }
  catch { throw new AppError(400, "Invalid JSON."); }
}
