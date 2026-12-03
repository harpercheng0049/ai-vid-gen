import "./env.mjs";
import { setTimeout as sleep } from "node:timers/promises";
import { getPool } from "../src/server/database.mjs";
import { Repository } from "../src/server/repository.mjs";
import { Providers } from "../src/server/providers.mjs";
import { MediaStorage } from "../src/server/storage.mjs";
import { renderVideo } from "../src/server/render.mjs";
import { runJob } from "../src/server/pipeline.mjs";

const pool = getPool();
const repository = new Repository(pool);
const providers = new Providers();
const storage = new MediaStorage();
let stopping = false;
process.on("SIGINT", () => { stopping = true; });
process.on("SIGTERM", () => { stopping = true; });
console.log("Video worker ready. Waiting for queued jobs.");
try {
  while (!stopping) {
    const job = await repository.claim();
    if (!job) { if (process.argv.includes("--once")) break; await sleep(2000); continue; }
    let leaseError;
    let heartbeat = Promise.resolve();
    const timer = setInterval(() => {
      heartbeat = heartbeat.then(() => repository.heartbeat(job.id, job.lease_token)).catch(error => { leaseError = error; });
    }, 30000);
    try {
      const videoId = await runJob(job, { repository, providers, storage, render: renderVideo,
        assertLease: () => { if (leaseError) throw leaseError; } });
      console.log("Video completed", { jobId: job.id, videoId });
    } catch (error) {
      console.error("Job failed", { jobId: job.id, type: error.name, stage: job.stage,
        provider: ["Replicate", "Cloudflare"].includes(error.provider) ? error.provider : undefined,
        providerStatus: Number.isInteger(error.providerStatus) ? error.providerStatus : undefined });
      if (process.argv.includes("--once")) process.exitCode = 1;
    }
    finally { clearInterval(timer); await heartbeat; }
    if (process.argv.includes("--once")) break;
  }
} finally { await providers.clients.tts?.close(); await pool.end(); }
