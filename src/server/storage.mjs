import "server-only";
import { mkdir, readFile, writeFile, rename, stat, unlink } from "node:fs/promises";
import { createReadStream } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { AppError } from "./errors.mjs";

export function firebaseStorageOptions({ cert, applicationDefault }, env = process.env) {
  const storageBucket = env.FIREBASE_STORAGE_BUCKET?.trim();
  if (!storageBucket || storageBucket.includes("://") || storageBucket.includes("/")) {
    throw new Error("FIREBASE_STORAGE_BUCKET must be a bucket name without gs:// or a path.");
  }
  const json = env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim();
  if (!json) return { credential: applicationDefault(), storageBucket };
  try {
    const account = JSON.parse(json);
    if (account?.type !== "service_account" ||
        ![account.project_id, account.client_email, account.private_key].every(value => typeof value === "string" && value.trim())) {
      throw new Error("Invalid service account.");
    }
    return {
      credential: cert({ projectId: account.project_id, clientEmail: account.client_email, privateKey: account.private_key }),
      storageBucket,
    };
  } catch {
    // Parser/SDK errors can include credential contents; never forward their message or cause.
    throw new Error("FIREBASE_SERVICE_ACCOUNT_JSON must contain valid service account JSON with a valid private key.");
  }
}

export function safeStoragePath(root, key) {
  if (!/^[a-f0-9-]{36}\/(audio\.wav|scene-\d+\.wav|image-\d+\.(png|jpg)|video\.mp4)$/.test(key)) throw new AppError(400, "Invalid media path.");
  const resolved = path.resolve(root, key);
  if (!resolved.startsWith(path.resolve(root) + path.sep)) throw new AppError(400, "Invalid media path.");
  return resolved;
}
export class MediaStorage {
  constructor(root = process.env.MEDIA_DIR || ".data/media") { this.root = path.resolve(root); }
  get cloud() {
    const mode = process.env.MEDIA_STORAGE || (process.env.FIREBASE_STORAGE_BUCKET ? "firebase" : "local");
    if (!["local", "firebase"].includes(mode)) throw new Error("MEDIA_STORAGE must be local or firebase.");
    if (process.env.VERCEL && mode !== "firebase") throw new Error("Configure Firebase storage before generating media on Vercel.");
    return mode === "firebase";
  }
  async bucket() {
    const { getApps, initializeApp, applicationDefault, cert } = await import("firebase-admin/app");
    const { getStorage } = await import("firebase-admin/storage");
    const app = getApps().find(app => app.name === "ai-vid-media") ||
      initializeApp(firebaseStorageOptions({ cert, applicationDefault }), "ai-vid-media");
    return getStorage(app).bucket();
  }
  async write(key, bytes, contentType) {
    const filename = safeStoragePath(this.root, key);
    if (this.cloud) {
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
    if (this.cloud) return (await (await this.bucket()).file(key).download())[0];
    return readFile(filename);
  }
  async deleteJob(id) {
    // Only exact files in this job's generated namespace; never follow external URLs
    // or recursively delete a directory derived from user input.
    if (!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(id)) throw new AppError(400, "Invalid media path.");
    const files = ["audio.wav", "video.mp4", ...Array.from({ length: 6 }, (_, i) =>
      [`scene-${i}.wav`, `image-${i}.png`, `image-${i}.jpg`]).flat()];
    const bucket = this.cloud ? await this.bucket() : null;
    const results = await Promise.allSettled(files.map(async file => {
      const key = `${id}/${file}`;
      const filename = safeStoragePath(this.root, key);
      if (bucket) await bucket.file(key).delete({ ignoreNotFound: true });
      else await unlink(filename).catch(error => { if (error.code !== "ENOENT") throw error; });
    }));
    if (results.some(result => result.status === "rejected")) throw new Error("Some media files could not be removed.");
  }
  async size(key) {
    const filename = safeStoragePath(this.root, key);
    if (this.cloud) return Number((await (await this.bucket()).file(key).getMetadata())[0].size);
    return (await stat(filename)).size;
  }
  async stream(key, options = {}) {
    const filename = safeStoragePath(this.root, key);
    if (this.cloud) return (await this.bucket()).file(key).createReadStream(options);
    return createReadStream(filename, options);
  }
}
export const mediaUrl = (id, file) => `/api/media/${id}/${file}`;
