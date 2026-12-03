import { endpoint, json, repository, readJson, publicJob } from "@/server/http.mjs";
import { createVideoSchema, requestIdSchema } from "@/lib/video-contract.mjs";
export const runtime = "nodejs";
export const GET = endpoint(async (_request, _context, account) =>
  json({ result: publicJob(await repository().latestJob(account.id)) }));
export const POST = endpoint(async (request, _context, account) => {
  const key = requestIdSchema.parse(request.headers.get("idempotency-key"));
  const input = createVideoSchema.parse(await readJson(request));
  return json({ result: publicJob(await repository().enqueue(account.id, key, input)) }, 202);
});
