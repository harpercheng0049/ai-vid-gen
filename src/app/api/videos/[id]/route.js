import { endpoint, json, repository } from "@/server/http.mjs";
import { AppError } from "@/server/errors.mjs";
export const runtime = "nodejs";
export const GET = endpoint(async (_request, context, account) => {
  const { id } = await context.params;
  if (!/^\d{1,10}$/.test(id)) throw new AppError(400, "Invalid video ID.");
  return json({ result: await repository().video(account.id, Number(id)) });
});
