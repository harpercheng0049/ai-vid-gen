-- Additive migration. Legacy tables/data are retained.
CREATE TABLE IF NOT EXISTS "user" (
  id serial PRIMARY KEY, name varchar NOT NULL, email varchar NOT NULL,
  "imageUrl" varchar, subscription boolean DEFAULT false, credits integer DEFAULT 30
);
CREATE TABLE IF NOT EXISTS "videoData" (
  id serial PRIMARY KEY, script json NOT NULL, "audioFileUrl" varchar NOT NULL,
  captions json NOT NULL, "imageList" varchar[], "createdBy" varchar NOT NULL
);
CREATE TABLE IF NOT EXISTS accounts (
  id text PRIMARY KEY, email text NOT NULL UNIQUE, name text NOT NULL,
  image_url text, credits integer NOT NULL DEFAULT 30 CHECK (credits >= 0),
  legacy_user_id integer UNIQUE REFERENCES "user"(id), created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS video_jobs (
  id uuid PRIMARY KEY, user_id text NOT NULL REFERENCES accounts(id),
  request_key uuid NOT NULL, input jsonb NOT NULL,
  status text NOT NULL DEFAULT 'queued' CHECK (status IN ('queued','running','completed','failed')),
  stage text NOT NULL DEFAULT 'queued', result jsonb NOT NULL DEFAULT '{}',
  charged boolean NOT NULL DEFAULT true, error text,
  attempt integer NOT NULL DEFAULT 1, lease_token uuid, lease_until timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, request_key)
);
CREATE UNIQUE INDEX IF NOT EXISTS video_jobs_one_active ON video_jobs(user_id) WHERE status IN ('queued','running');
CREATE INDEX IF NOT EXISTS video_jobs_queue ON video_jobs(status, created_at);
CREATE TABLE IF NOT EXISTS job_attempts (
  id bigserial PRIMARY KEY, user_id text NOT NULL REFERENCES accounts(id),
  job_id uuid NOT NULL REFERENCES video_jobs(id), created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS job_attempts_rate ON job_attempts(user_id, created_at);
ALTER TABLE "videoData" ADD COLUMN IF NOT EXISTS "ownerId" text REFERENCES accounts(id);
ALTER TABLE "videoData" ADD COLUMN IF NOT EXISTS "jobId" uuid UNIQUE REFERENCES video_jobs(id);
ALTER TABLE "videoData" ADD COLUMN IF NOT EXISTS "durationSeconds" double precision;
ALTER TABLE "videoData" ADD COLUMN IF NOT EXISTS "sceneTimings" jsonb;
ALTER TABLE "videoData" ADD COLUMN IF NOT EXISTS "exportPath" text;
CREATE INDEX IF NOT EXISTS video_owner ON "videoData"("ownerId");
