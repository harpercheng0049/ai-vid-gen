import "server-only";
import { AppError } from "./errors.mjs";

export const CLOUDFLARE_IMAGE_MODEL = "@cf/black-forest-labs/flux-1-schnell";
const MAX_IMAGE_BYTES = 20 * 1024 * 1024;

export function imageFormat(bytes) {
  if (bytes.subarray(0, 8).toString("hex") === "89504e470d0a1a0a") return { extension: "png", contentType: "image/png" };
  if (bytes.subarray(0, 3).toString("hex") === "ffd8ff" && bytes.subarray(-2).toString("hex") === "ffd9") return { extension: "jpg", contentType: "image/jpeg" };
  throw new AppError(502, "Image service returned an unsupported or incomplete image.");
}

export function cloudflareConfig(env = process.env) {
  if (!/^[a-f0-9]{32}$/i.test(env.CLOUDFLARE_ACCOUNT_ID || "") || !env.CLOUDFLARE_API_TOKEN?.trim()) {
    throw new AppError(503, "Configure CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN before generating images.");
  }
  return { accountId: env.CLOUDFLARE_ACCOUNT_ID, token: env.CLOUDFLARE_API_TOKEN.trim() };
}

function serviceError(status) {
  const message = status === 401 || status === 403
    ? "Cloudflare image access denied. Check the account ID and Workers AI token permissions."
    : status === 429
      ? "Cloudflare image quota or rate limit reached. Wait before retrying; the Free daily allowance resets at 08:00 Taiwan time."
      : status === 402
        ? "Cloudflare rejected the image request due to account quota or billing. Check the Workers Free allowance before retrying."
        : "Cloudflare image request failed. Check Workers AI usage and service status before retrying.";
  return Object.assign(new AppError(502, message), { provider: "Cloudflare", providerStatus: status });
}

export async function generateCloudflareImage(prompt, { env = process.env, fetchImpl = fetch } = {}) {
  const { accountId, token } = cloudflareConfig(env);
  if (typeof prompt !== "string" || !prompt.trim() || prompt.length > 2048) throw new AppError(502, "Image prompt must contain 1 to 2048 characters.");
  try {
    const response = await fetchImpl(`https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/${CLOUDFLARE_IMAGE_MODEL}`, {
      method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ prompt, steps: 4 }), signal: AbortSignal.timeout(90000), redirect: "error",
    });
    if (!response.ok) { await response.body?.cancel(); throw serviceError(response.status); }
    // Bound the base64 JSON response before parsing it; never log provider bodies.
    const chunks = [];
    let size = 0;
    for await (const chunk of response.body) {
      size += chunk.length;
      if (size > Math.ceil(MAX_IMAGE_BYTES * 4 / 3) + 65536) throw new AppError(502, "Image response is too large.");
      chunks.push(chunk);
    }
    const payload = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    if (payload.success !== true) throw serviceError(response.status);
    const encoded = payload.result?.image;
    if (typeof encoded !== "string" || !encoded.length || encoded.length % 4 !== 0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(encoded)) throw new AppError(502, "Cloudflare returned invalid image data.");
    const bytes = Buffer.from(encoded, "base64");
    if (bytes.length > MAX_IMAGE_BYTES) throw new AppError(502, "Image response is too large.");
    imageFormat(bytes);
    return bytes;
  } catch (error) {
    if (error instanceof AppError) throw error;
    // Fetch errors can contain request details. Expose only a fixed safe message.
    throw serviceError(undefined);
  }
}
