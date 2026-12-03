import { endpoint, json, repository, publicJob } from "@/server/http.mjs";
import { requestIdSchema } from "@/lib/video-contract.mjs";
export const runtime = "nodejs";
export const GET = endpoint(async (_request, context, account) => {
  const id = requestIdSchema.parse((await context.params).id);
  return json({ result: publicJob(await repository().job(account.id, id)) });
});
export const POST = endpoint(async (_request, context, account) => {
  const id = requestIdSchema.parse((await context.params).id);
  return json({ result: publicJob(await repository().retry(account.id, id)) }, 202);
});
