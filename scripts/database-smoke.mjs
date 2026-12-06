import "./env.mjs";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { getPool } from "../src/server/database.mjs";
import { Repository } from "../src/server/repository.mjs";
const db = getPool();
const schema = `verify_${randomUUID().replaceAll("-", "")}`;
// The only schema dropped by this script is the randomly named one it creates.
if (!/^verify_[a-f0-9]{32}$/.test(schema)) throw new Error("Unsafe test schema.");
let created = false;
try {
  await db.query(`CREATE SCHEMA "${schema}"`); created = true;
  const isolated = {
    async connect() {
      const c = await db.connect();
      let transaction = false;
      return {
        async query(sql, values) {
          if (sql === "BEGIN") {
            await c.query("BEGIN"); transaction = true;
            return c.query(`SET LOCAL search_path TO "${schema}"`);
          }
          if (sql === "COMMIT" || sql === "ROLLBACK") {
            const result = await c.query(sql); transaction = false; return result;
          }
          if (transaction) return c.query(sql, values);
          // Neon pooled connections reset session settings between transactions.
          await c.query("BEGIN");
          try {
            await c.query(`SET LOCAL search_path TO "${schema}"`);
            const result = await c.query(sql, values);
            await c.query("COMMIT"); return result;
          } catch (error) { await c.query("ROLLBACK"); throw error; }
        },
        release: () => c.release(),
      };
    },
    async query(sql, values) { const c = await this.connect(); try { return await c.query(sql, values); } finally { c.release(); } },
  };
  await isolated.query(await readFile(new URL("../migrations/001_jobs.sql", import.meta.url), "utf8"));
  const r = new Repository(isolated);
  const identity = { id: "test-user", email: "test@example.invalid", name: "Test", imageUrl: null };
  const input = { topic: "Test concurrent requests", imageStyle: "Cartoon", duration: 15 };
  await r.account(identity);
  const key = randomUUID();
  const jobs = await Promise.all(Array.from({ length: 5 }, () => r.enqueue(identity.id, key, input)));
  assert.equal(new Set(jobs.map(j => j.id)).size, 1);
  assert.equal((await r.account(identity)).credits, 20);
  const claims = await Promise.all(Array.from({ length: 4 }, () => r.claim()));
  assert.equal(claims.filter(Boolean).length, 1);
  const claimed = claims.find(Boolean);
  await Promise.all(Array.from({ length: 4 }, () => r.fail(claimed, "Test failure")));
  assert.equal((await r.account(identity)).credits, 30);
  await Promise.all(Array.from({ length: 4 }, () => r.retry(identity.id, claimed.id)));
  assert.equal((await r.account(identity)).credits, 20);
  console.log("PASS: real PostgreSQL parallel enqueue, worker claiming, refunds and retry. No production rows accessed.");
} catch (error) {
  console.error("Database verification failed", { type: error.name, code: error.code });
  process.exitCode = 1;
} finally {
  if (created) await db.query(`DROP SCHEMA "${schema}" CASCADE`);
  await db.end();
}
