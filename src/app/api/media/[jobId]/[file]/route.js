import { endpoint, repository } from "@/server/http.mjs";
import { MediaStorage } from "@/server/storage.mjs";
import { serveMedia } from "@/server/media.mjs";
export const runtime = "nodejs";
export const GET = endpoint(async (request, context, account) =>
  serveMedia(request, await context.params, account, { repository: repository(), storage: new MediaStorage() }));
