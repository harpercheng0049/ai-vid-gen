import { randomUUID } from "node:crypto";
import { AppError } from "./errors.mjs";
import { VIDEO_COST } from "../lib/video-contract.mjs";

export class Repository {
  constructor(pool) { this.pool = pool; }
  async transaction(fn) {
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      const result = await fn(client);
      await client.query("COMMIT");
      return result;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally { client.release(); }
  }
  async account(identity) {
    return this.transaction(async c => {
      // Serializes first-login adoption without trusting browser-supplied email.
      await c.query("SELECT pg_advisory_xact_lock(hashtext($1))", [identity.email]);
      const existing = (await c.query("SELECT * FROM accounts WHERE id=$1", [identity.id])).rows[0];
      if (existing) return existing;
      const claimed = (await c.query("SELECT id FROM accounts WHERE email=$1", [identity.email])).rows;
      if (claimed.length) throw new AppError(409, "This email is already linked to another account.");
      const legacy = (await c.query('SELECT id,credits FROM "user" WHERE email=$1 ORDER BY id', [identity.email])).rows;
      if (legacy.length > 1) throw new AppError(409, "Duplicate legacy accounts need to be reconciled before continuing.");
      const credits = legacy[0] ? Math.max(0, legacy[0].credits ?? 0) : 30;
      const account = (await c.query(`INSERT INTO accounts(id,email,name,image_url,credits,legacy_user_id)
        VALUES($1,$2,$3,$4,$5,$6) RETURNING *`,
        [identity.id, identity.email, identity.name, identity.imageUrl, credits, legacy[0]?.id ?? null])).rows[0];
      if (legacy.length) await c.query('UPDATE "videoData" SET "ownerId"=$1 WHERE "ownerId" IS NULL AND "createdBy"=$2', [identity.id, identity.email]);
      return account;
    });
  }
  async listVideos(userId) {
    return (await this.pool.query('SELECT * FROM "videoData" WHERE "ownerId"=$1 ORDER BY id DESC LIMIT 100', [userId])).rows;
  }
  async video(userId, id) {
    const video = (await this.pool.query('SELECT * FROM "videoData" WHERE "ownerId"=$1 AND id=$2', [userId, id])).rows[0];
    if (!video) throw new AppError(404, "Video not found.");
    return video;
  }
  async job(userId, id) {
    const job = (await this.pool.query("SELECT * FROM video_jobs WHERE user_id=$1 AND id=$2", [userId, id])).rows[0];
    if (!job) throw new AppError(404, "Job not found.");
    return job;
  }
  async deleteVideo(userId, id) {
    return this.transaction(async c => {
      const video = (await c.query('SELECT * FROM "videoData" WHERE "ownerId"=$1 AND id=$2 FOR UPDATE', [userId, id])).rows[0];
      if (!video) throw new AppError(404, "Video not found.");
      if (video.jobId) {
        const job = (await c.query("SELECT * FROM video_jobs WHERE id=$1 AND user_id=$2 FOR UPDATE", [video.jobId, userId])).rows[0];
        if (!job || job.status !== "completed") throw new AppError(409, "This video cannot be deleted while processing.");
        // Keep attempt history and request keys so deletion cannot reset quotas or charge again.
        await c.query("UPDATE video_jobs SET result=$2,updated_at=now() WHERE id=$1", [job.id, JSON.stringify({ deleted: true })]);
      }
      await c.query('DELETE FROM "videoData" WHERE "ownerId"=$1 AND id=$2', [userId, id]);
      return video;
    });
  }
  async latestJob(userId) {
    return (await this.pool.query("SELECT * FROM video_jobs WHERE user_id=$1 AND result->>'deleted' IS DISTINCT FROM 'true' ORDER BY updated_at DESC LIMIT 1", [userId])).rows[0] ?? null;
  }
  async checkQuota(c, userId) {
    const account = (await c.query("SELECT * FROM accounts WHERE id=$1 FOR UPDATE", [userId])).rows[0];
    if (!account) throw new AppError(401, "Account not found.");
    const active = (await c.query("SELECT id FROM video_jobs WHERE user_id=$1 AND status IN ('queued','running')", [userId])).rows;
    if (active.length) throw new AppError(409, "You already have a video in progress.");
    const count = (await c.query("SELECT count(*)::int AS count FROM job_attempts WHERE user_id=$1 AND created_at > now()-interval '1 hour'", [userId])).rows[0].count;
    if (count >= 5) throw new AppError(429, "You can start up to five attempts per hour. Please try again later.");
    if (account.credits < VIDEO_COST) throw new AppError(402, "You need at least 10 credits to create a video.");
  }
  async enqueue(userId, requestKey, input) {
    return this.transaction(async c => {
      await c.query("SELECT id FROM accounts WHERE id=$1 FOR UPDATE", [userId]);
      const existing = (await c.query("SELECT * FROM video_jobs WHERE user_id=$1 AND request_key=$2", [userId, requestKey])).rows[0];
      if (existing) {
        if (Object.keys(input).some(key => existing.input[key] !== input[key])) throw new AppError(409, "Request key already used with different input.");
        return existing;
      }
      await this.checkQuota(c, userId);
      const job = (await c.query("INSERT INTO video_jobs(id,user_id,request_key,input) VALUES($1,$2,$3,$4) RETURNING *", [randomUUID(), userId, requestKey, JSON.stringify(input)])).rows[0];
      await c.query("UPDATE accounts SET credits=credits-$2 WHERE id=$1", [userId, VIDEO_COST]);
      await c.query("INSERT INTO job_attempts(user_id,job_id) VALUES($1,$2)", [userId, job.id]);
      return job;
    });
  }
  async retry(userId, id) {
    return this.transaction(async c => {
      await c.query("SELECT id FROM accounts WHERE id=$1 FOR UPDATE", [userId]);
      const job = (await c.query("SELECT * FROM video_jobs WHERE id=$1 AND user_id=$2 FOR UPDATE", [id, userId])).rows[0];
      if (!job) throw new AppError(404, "Job not found.");
      if (job.status !== "failed") return job;
      await this.checkQuota(c, userId);
      await c.query("UPDATE accounts SET credits=credits-$2 WHERE id=$1", [userId, VIDEO_COST]);
      await c.query("INSERT INTO job_attempts(user_id,job_id) VALUES($1,$2)", [userId, id]);
      return (await c.query("UPDATE video_jobs SET status='queued',charged=true,error=null,attempt=attempt+1,updated_at=now() WHERE id=$1 RETURNING *", [id])).rows[0];
    });
  }
  async claim() {
    const token = randomUUID();
    return (await this.pool.query(`UPDATE video_jobs SET status='running',lease_token=$1,
      lease_until=now()+interval '2 minutes',updated_at=now() WHERE id=(
      SELECT id FROM video_jobs WHERE status='queued' OR (status='running' AND lease_until<now())
      ORDER BY created_at FOR UPDATE SKIP LOCKED LIMIT 1) RETURNING *`, [token])).rows[0];
  }
  async claimForUser(userId, id) {
    // A request can advance only its owner's chosen job. The lease outlives
    // the route's 180-second limit, preventing two tabs from generating twice.
    return (await this.pool.query(`UPDATE video_jobs SET status='running',lease_token=$3,
      lease_until=now()+interval '4 minutes',updated_at=now()
      WHERE id=$1 AND user_id=$2 AND (status='queued' OR (status='running' AND lease_until<now()))
      RETURNING *`, [id, userId, randomUUID()])).rows[0];
  }
  async releaseStep(job) {
    await this.pool.query(`UPDATE video_jobs SET status='queued',lease_token=null,lease_until=null,updated_at=now()
      WHERE id=$1 AND lease_token=$2 AND status='running'`, [job.id, job.lease_token]);
  }
  async heartbeat(id, token) {
    const result = await this.pool.query("UPDATE video_jobs SET lease_until=now()+interval '2 minutes' WHERE id=$1 AND lease_token=$2 AND status='running' RETURNING id", [id, token]);
    if (!result.rows.length) throw new AppError(409, "Worker lease lost.");
  }
  async checkpoint(job, stage, result) {
    const rows = (await this.pool.query("UPDATE video_jobs SET stage=$3,result=$4,updated_at=now() WHERE id=$1 AND lease_token=$2 AND status='running' RETURNING id", [job.id, job.lease_token, stage, JSON.stringify(result)])).rows;
    if (!rows.length) throw new AppError(409, "Worker lease lost.");
  }
  async fail(job, message) {
    return this.transaction(async c => {
      // Consistent lock order with enqueue/retry prevents deadlocks.
      await c.query("SELECT id FROM accounts WHERE id=$1 FOR UPDATE", [job.user_id]);
      const rows = (await c.query("UPDATE video_jobs SET status='failed',charged=false,error=$3,lease_until=null,updated_at=now() WHERE id=$1 AND lease_token=$2 AND status='running' RETURNING id", [job.id, job.lease_token, message])).rows;
      if (rows.length) await c.query("UPDATE accounts SET credits=credits+$2 WHERE id=$1", [job.user_id, VIDEO_COST]);
    });
  }
  async complete(job, video) {
    return this.transaction(async c => {
      const current = (await c.query("SELECT * FROM video_jobs WHERE id=$1 AND lease_token=$2 AND status='running' FOR UPDATE", [job.id, job.lease_token])).rows[0];
      if (!current) throw new AppError(409, "Worker lease lost.");
      const saved = (await c.query(`INSERT INTO "videoData"(script,"audioFileUrl",captions,"imageList","createdBy","ownerId","jobId","durationSeconds","sceneTimings","exportPath")
        VALUES($1,$2,$3,$4,$5::text,$5::text,$6,$7,$8,$9) ON CONFLICT ("jobId") DO UPDATE SET "exportPath"=EXCLUDED."exportPath" RETURNING id`,
      [JSON.stringify(video.script), video.audioFileUrl, JSON.stringify(video.captions), video.imageList, job.user_id, job.id, video.durationSeconds, JSON.stringify(video.sceneTimings), video.exportPath])).rows[0];
      await c.query("UPDATE video_jobs SET status='completed',stage='completed',result=result || $2::jsonb,lease_until=null,updated_at=now() WHERE id=$1", [job.id, JSON.stringify({ videoId: saved.id })]);
      return saved.id;
    });
  }
}
