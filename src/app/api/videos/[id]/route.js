import { endpoint, json, repository } from "@/server/http.mjs";
import { AppError } from "@/server/errors.mjs";
import { deleteVideo } from "@/server/delete-video.mjs";
import { MediaStorage } from "@/server/storage.mjs";
export const runtime = "nodejs";
export const GET = endpoint(async (_request, context, account) => {
  const { id } = await context.params;
  if (!/^\d{1,10}$/.test(id)) throw new AppError(400, "Invalid video ID.");
  return json({ result: await repository().video(account.id, Number(id)) });
});
export const DELETE = endpoint(async (_request, context, account) => {
  const { id } = await context.params;
  if (!/^\d{1,10}$/.test(id)) throw new AppError(400, "Invalid video ID.");
  return json({ result: await deleteVideo(account.id, Number(id), { repository: repository(), storage: new MediaStorage() }) });
});
