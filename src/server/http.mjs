import "server-only";
import { auth, currentUser } from "@clerk/nextjs/server";
import { getPool } from "./database.mjs";
import { Repository } from "./repository.mjs";
import { AppError, publicError } from "./errors.mjs";
import { assertRequestOrigin } from "./request-security.mjs";
export { readJson } from "./request-security.mjs";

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
      assertRequestOrigin(request);
      const account = await requireAccount();
      return await handler(request, context, account);
    } catch (error) {
      const result = publicError(error);
      if (result.status >= 500) console.error("API request failed", { type: error?.name });
      return json({ error: result.error }, result.status);
    }
  };
}
export function publicJob(job) {
  if (!job) return null;
  return { id: job.id, status: job.status, stage: job.stage, error: job.error,
    videoId: job.result.videoId, updatedAt: job.updated_at, attempt: job.attempt };
}
