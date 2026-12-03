import "./env.mjs";
import { Providers } from "../src/server/providers.mjs";
import { GoogleGenAI } from "@google/genai";
import { getPool } from "../src/server/database.mjs";
import { cloudflareConfig, CLOUDFLARE_IMAGE_MODEL } from "../src/server/cloudflare-images.mjs";

const providers = new Providers();
const checks = [
  ["database", async () => { await getPool().query("SELECT 1"); }],
  ["Gemini model", async () => {
    await new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY }).models.get({ model: process.env.GEMINI_MODEL });
  }],
  ["Google TTS", async () => { await providers.tts().listVoices({ languageCode: "en-US" }, { timeout: 15000 }); }],
  ["AssemblyAI", async () => { await providers.assemblyRequest("/transcript?limit=1"); }],
  ["Image provider access", async () => {
    if (providers.imageProvider === "cloudflare") {
      const { accountId, token } = cloudflareConfig();
      const response = await fetch(`https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/models/search?name=${encodeURIComponent(CLOUDFLARE_IMAGE_MODEL)}`, {
        headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(15000), redirect: "error",
      });
      if (!response.ok) throw Object.assign(new Error("Cloudflare model access failed"), { status: response.status });
      const data = await response.json();
      if (!data.success || !data.result?.some(model => model.name === CLOUDFLARE_IMAGE_MODEL)) throw new Error("Cloudflare model unavailable");
      return;
    }
    const model = process.env.REPLICATE_MODEL || "bytedance/sdxl-lightning-4step:6f7a773af6fc3e8de9d5a3c00be77c17308914bf67772726aff83496ba1e3bbe";
    const [owner, nameAndVersion] = model.split("/");
    const [name, version] = nameAndVersion.split(":");
    await providers.replicate().models.versions.get(owner, name, version);
  }],
];
try {
  await Promise.all(checks.map(async ([service, check]) => {
    try { await check(); console.log(JSON.stringify({ service, ok: true })); }
    catch (error) { process.exitCode = 1; console.log(JSON.stringify({ service, ok: false, type: error.name, code: error.code ?? error.status ?? error.response?.status })); }
  }));
} finally { await providers.clients.tts?.close(); await getPool().end(); }
