import { endpoint, json, repository, publicJob } from "@/server/http.mjs";
import { requestIdSchema } from "@/lib/video-contract.mjs";
import { advanceJob } from "@/server/advance-job.mjs";
import { Providers } from "@/server/providers.mjs";
import { MediaStorage } from "@/server/storage.mjs";

export const runtime = "nodejs";
export const maxDuration = 180;
export const POST = endpoint(async (_request, context, account) => {
  const id = requestIdSchema.parse((await context.params).id);
  const providers = new Providers();
  try {
    const job = await advanceJob(account.id, id, { repository: repository(), providers, storage: new MediaStorage() });
    return json({ result: publicJob(job) });
  } finally { await providers.clients.tts?.close(); }
});
