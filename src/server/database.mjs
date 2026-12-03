import "server-only";
import { Pool, neonConfig } from "@neondatabase/serverless";
import ws from "ws";

neonConfig.webSocketConstructor = ws;
let pool;
export function getPool() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required.");
  pool ??= new Pool({ connectionString: process.env.DATABASE_URL, max: 5,
    connectionTimeoutMillis: 15000, idleTimeoutMillis: 30000 });
  return pool;
}
