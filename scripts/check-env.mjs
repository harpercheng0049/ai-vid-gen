import "./env.mjs";

const present = name => !!process.env[name]?.trim();
const required = ["DATABASE_URL", "CLERK_SECRET_KEY", "NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY", "GEMINI_API_KEY",
  "GEMINI_MODEL", "ASSEMBLYAI_API_KEY"];
if ((process.env.IMAGE_PROVIDER || "cloudflare") === "cloudflare") required.push("CLOUDFLARE_ACCOUNT_ID", "CLOUDFLARE_API_TOKEN");
else required.push("REPLICATE_API_TOKEN");
if (process.argv.includes("--production") || process.env.VERCEL) required.push("APP_ORIGIN", "FIREBASE_STORAGE_BUCKET");
const optional = ["APP_ORIGIN", "GOOGLE_API_KEY", "GOOGLE_APPLICATION_CREDENTIALS", "TTS_VOICE", "ASSEMBLYAI_MODELS", "IMAGE_PROVIDER",
  "MEDIA_STORAGE", "MEDIA_DIR", "FIREBASE_STORAGE_BUCKET", "FIREBASE_SERVICE_ACCOUNT_JSON", "REPLICATE_API_TOKEN", "REPLICATE_MODEL"];
const obsolete = ["NEXT_PUBLIC_DRIZZLE_DATABASE_URL", "NEXT_PUBLIC_GEMINI_API_KEY", "NEXT_PUBLIC_FIREBASE_API_KEY", "CAPTION_API",
  "NEXT_PUBLIC_CLERK_SIGN_IN_URL", "NEXT_PUBLIC_CLERK_SIGN_UP_URL", "NEXT_PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL", "NEXT_PUBLIC_CLERK_SIGN_UP_FALLBACK_REDIRECT_URL"];
console.log(JSON.stringify({
  scope: "local process only; no Vercel values were read", required: required.map(name => ({ name, present: present(name) })),
  optionalPresent: optional.filter(name => !required.includes(name) && present(name)),
  obsoletePresent: obsolete.filter(present),
  notes: ["ADC may supply credentials without an environment variable; this check does not authenticate.",
    "GOOGLE_API_KEY is needed for TTS unless ADC is configured.",
    "FIREBASE_SERVICE_ACCOUNT_JSON or ADC is needed for Firebase storage.",
    "Remove obsolete cloud variables only after deploying the new version."],
}, null, 2));
if (required.some(name => !present(name))) process.exitCode = 1;
