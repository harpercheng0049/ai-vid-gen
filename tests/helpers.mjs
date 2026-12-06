import { PGlite } from "@electric-sql/pglite";
import { readFile } from "node:fs/promises";
import { Repository } from "../src/server/repository.mjs";

export function wav(seconds = 1) {
  const rate = 24000, data = Buffer.alloc(Math.round(seconds * rate) * 2);
  for (let i = 0; i < data.length / 2; i++) data.writeInt16LE(Math.round(Math.sin(i * 2 * Math.PI * 440 / rate) * 500), i * 2);
  const h = Buffer.alloc(44);
  h.write("RIFF"); h.writeUInt32LE(36 + data.length, 4); h.write("WAVEfmt ", 8);
  h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
  h.writeUInt32LE(rate, 24); h.writeUInt32LE(rate * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34);
  h.write("data", 36); h.writeUInt32LE(data.length, 40);
  return Buffer.concat([h, data]);
}
export const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=", "base64");
export const input = { topic: "A small moon adventure", imageStyle: "Cartoon", duration: 15 };
export const identity = id => ({ id, email: `${id}@example.test`, name: id, imageUrl: null });

export async function testDatabase() {
  const db = new PGlite();
  await db.exec(await readFile(new URL("../migrations/001_jobs.sql", import.meta.url), "utf8"));
  // PGlite runs one session. Queue transaction clients; real PostgreSQL also tested separately.
  let tail = Promise.resolve();
  const pool = {
    async connect() {
      const before = tail;
      let release;
      tail = new Promise(resolve => { release = resolve; });
      await before;
      return { query: (sql, values) => db.query(sql, values), release };
    },
    async query(sql, values) {
      const c = await this.connect();
      try { return await c.query(sql, values); } finally { c.release(); }
    },
  };
  return { db, pool, repository: new Repository(pool) };
}
