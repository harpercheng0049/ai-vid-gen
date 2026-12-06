import { endpoint, json, repository } from "@/server/http.mjs";
export const runtime = "nodejs";
export const GET = endpoint(async (_request, _context, account) =>
  json({ result: await repository().listVideos(account.id) }));
