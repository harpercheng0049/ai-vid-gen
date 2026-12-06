import "./env.mjs";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
const names = ["DATABASE_URL", "GEMINI_API_KEY", "GOOGLE_API_KEY", "CLERK_SECRET_KEY", "ASSEMBLYAI_API_KEY", "REPLICATE_API_TOKEN", "CLOUDFLARE_API_TOKEN", "FIREBASE_SERVICE_ACCOUNT_JSON"];
let files = 0, matches = 0;
async function scan(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const filename = path.join(directory, entry.name);
    if (entry.isDirectory()) await scan(filename);
    else if (filename.endsWith(".js")) {
      files++;
      const text = await readFile(filename, "utf8");
      for (const name of names) if (process.env[name] && text.includes(process.env[name])) { matches++; console.error("Secret found in client bundle", { name, file: filename }); }
      if (/postgres(?:ql)?:\/\//i.test(text)) { matches++; console.error("Database URL pattern found", { file: filename }); }
      if (/-----BEGIN (?:RSA |EC )?PRIVATE KEY-----/.test(text)) { matches++; console.error("Private key pattern found", { file: filename }); }
    }
  }
}
await scan(".next/static");
console.log(JSON.stringify({ files, secretMatches: matches }));
if (matches) process.exitCode = 1;
