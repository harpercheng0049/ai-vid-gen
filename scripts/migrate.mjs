import "./env.mjs";
import { readFile } from "node:fs/promises";
import { getPool } from "../src/server/database.mjs";
const pool = getPool();
const client = await pool.connect();
try {
  await client.query("BEGIN");
  await client.query("SELECT pg_advisory_xact_lock(8675309)");
  await client.query(await readFile(new URL("../migrations/001_jobs.sql", import.meta.url), "utf8"));
  await client.query("COMMIT");
  console.log("Additive database migration applied successfully.");
} catch (error) {
  await client.query("ROLLBACK");
  console.error("Migration failed", { type: error.name, code: error.code });
  process.exitCode = 1;
} finally { client.release(); await pool.end(); }
