import "./env.mjs";
import { execFileSync } from "node:child_process";
import { Pool, neonConfig } from "@neondatabase/serverless";
import ws from "ws";

// Read the previously committed credential only in memory. Never log URLs,
// passwords, provider errors, or the contents of the historical file.
neonConfig.webSocketConstructor = ws;
// HEAD no longer contains this file after the security cleanup is committed.
// An explicit historical revision may also be supplied as the first argument.
const gitOptions = { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] };
const revision = process.argv[2] || execFileSync("git", ["log", "-1", "--format=%H", "--diff-filter=AM", "--", "drizzle.config.js"], gitOptions).trim();
if (!revision || !/^[a-f0-9]{7,40}$/i.test(revision)) throw new Error("Supply the historical commit hash containing drizzle.config.js.");
const oldSource = execFileSync("git", ["show", `${revision}:drizzle.config.js`], gitOptions);
const oldConnection = oldSource.match(/postgres(?:ql)?:\/\/[^"'\s]+/)?.[0];
if (!oldConnection || !process.env.DATABASE_URL) throw new Error("Both connection configurations are needed for verification.");
const before = new URL(oldConnection);
const after = new URL(process.env.DATABASE_URL);
const sameTarget = before.hostname.replace("-pooler.", ".") === after.hostname.replace("-pooler.", ".") && before.pathname === after.pathname && before.username === after.username;
const passwordChanged = before.password !== after.password;
console.log(JSON.stringify({ sameTarget, passwordChanged }));
const createPool = connectionString => new Pool({ connectionString, max: 1, connectionTimeoutMillis: 15000, idleTimeoutMillis: 1000 });
const current = createPool(process.env.DATABASE_URL);
const previous = createPool(oldConnection);
let currentOK = false, oldRejected = false;
try {
  try {
    const result = await current.query("SELECT 1 AS ok, to_regclass('public.accounts') IS NOT NULL AS accounts, to_regclass('public.video_jobs') IS NOT NULL AS jobs, to_regclass('public.job_attempts') IS NOT NULL AS attempts");
    currentOK = result.rows[0].ok === 1 && result.rows[0].accounts && result.rows[0].jobs && result.rows[0].attempts;
    console.log(JSON.stringify({ currentConnection: true, migratedTablesPresent: currentOK }));
  } catch (error) { console.log(JSON.stringify({ currentConnection: false, code: error.code, type: error.name })); }
  try {
    await previous.query("SELECT 1");
    console.log(JSON.stringify({ oldCredentialRejected: false }));
  } catch (error) {
    oldRejected = error.code === "28P01";
    console.log(JSON.stringify({ oldCredentialRejected: oldRejected, code: error.code, type: error.name }));
  }
} finally { await Promise.allSettled([current.end(), previous.end()]); }
if (!sameTarget || !passwordChanged || !currentOK || !oldRejected) process.exitCode = 1;
