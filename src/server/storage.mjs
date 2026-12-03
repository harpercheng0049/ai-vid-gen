import "server-only";
import { mkdir, readFile, writeFile, rename } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { AppError } from "./errors.mjs";

export function safeStoragePath(root, key) {
  if (!/^[a-f0-9-]{36}\/(audio\.wav|scene-\d+\.wav|image-\d+\.(png|jpg)|video\.mp4)$/.test(key)) throw new AppError(400, "Invalid media path.");
  const resolved = path.resolve(root, key);
  if (!resolved.startsWith(path.resolve(root) + path.sep)) throw new AppError(400, "Invalid media path.");
  return resolved;
}
export class MediaStorage {
  constructor(root = process.env.MEDIA_DIR || ".data/media") { this.root = path.resolve(root); }
  async bucket() {
    const { getApps, initializeApp, applicationDefault } = await import("firebase-admin/app");
    const { getStorage } = await import("firebase-admin/storage");
    if (!process.env.FIREBASE_STORAGE_BUCKET) throw new Error("FIREBASE_STORAGE_BUCKET is required.");
    const app = getApps()[0] || initializeApp({ credential: applicationDefault(), storageBucket: process.env.FIREBASE_STORAGE_BUCKET });
    return getStorage(app).bucket();
  }
  async write(key, bytes, contentType) {
    const filename = safeStoragePath(this.root, key);
    if (process.env.MEDIA_STORAGE === "firebase") {
      await (await this.bucket()).file(key).save(bytes, { resumable: false, contentType });
      return;
    }
    await mkdir(path.dirname(filename), { recursive: true });
    const temp = filename + "." + randomUUID() + ".tmp";
    await writeFile(temp, bytes);
    await rename(temp, filename);
  }
  async read(key) {
    const filename = safeStoragePath(this.root, key);
    if (process.env.MEDIA_STORAGE === "firebase") return (await (await this.bucket()).file(key).download())[0];
    return readFile(filename);
  }
}
export const mediaUrl = (id, file) => `/api/media/${id}/${file}`;
