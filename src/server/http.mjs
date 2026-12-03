import "server-only";
import { auth, currentUser } from "@clerk/nextjs/server";
import { getPool } from "./database.mjs";
import { Repository } from "./repository.mjs";
import { AppError, publicError } from "./errors.mjs";

export const repository = () => new Repository(getPool());
export async function requireAccount() {
  const { userId } = await auth();
  if (!userId) throw new AppError(401, "Please sign in.");
  const existing = (await getPool().query("SELECT * FROM accounts WHERE id=$1", [userId])).rows[0];
  if (existing) return existing;
  const user = await currentUser();
  const email = user?.emailAddresses.find(item => item.id === user.primaryEmailAddressId);
  if (!email || email.verification?.status !== "verified") throw new AppError(403, "Verify your email address before continuing.");
  return repository().account({ id: userId, email: email.emailAddress,
    name: user.fullName || user.username || email.emailAddress, imageUrl: user.imageUrl });
}
export function json(data, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
}
export function endpoint(handler) {
  return async (request, context) => {
    try {
      if (!["GET", "HEAD"].includes(request.method)) {
        const origin = request.headers.get("origin");
        const expected = process.env.APP_ORIGIN || new URL(request.url).origin;
        if (origin && origin !== expected) throw new AppError(403, "Cross-origin requests are not allowed.");
      }
      const account = await requireAccount();
      return await handler(request, context, account);
    } catch (error) {
      const result = publicError(error);
      if (result.status >= 500) console.error("API request failed", { type: error?.name });
      return json({ error: result.error }, result.status);
    }
  };
}
export async function readJson(request) {
  if (!request.headers.get("content-type")?.includes("application/json")) throw new AppError(415, "Expected JSON.");
  const reader = request.body?.getReader();
  if (!reader) throw new AppError(400, "Missing request body.");
  const chunks = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > 8192) { await reader.cancel(); throw new AppError(413, "Request is too large."); }
    chunks.push(Buffer.from(value));
  }
  try { return JSON.parse(Buffer.concat(chunks).toString("utf8")); }
  catch { throw new AppError(400, "Invalid JSON."); }
}
export function publicJob(job) {
  if (!job) return null;
  return { id: job.id, status: job.status, stage: job.stage, error: job.error,
    videoId: job.result.videoId, updatedAt: job.updated_at, attempt: job.attempt };
}
