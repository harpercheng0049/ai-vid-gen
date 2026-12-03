import { endpoint, json } from "@/server/http.mjs";
export const runtime = "nodejs";
export const GET = endpoint(async (_request, _context, account) =>
  json({ result: { id: account.id, name: account.name, credits: account.credits } }));
