import "server-only";
import { runJobStep } from "./pipeline.mjs";

export async function advanceJob(userId, id, dependencies) {
  const { repository } = dependencies;
  await repository.job(userId, id); // Reject unknown/other users' jobs before any provider call.
  const job = await repository.claimForUser(userId, id);
  if (!job) return repository.job(userId, id);
  await runJobStep(job, dependencies);
  await repository.releaseStep(job);
  return repository.job(userId, id);
}
