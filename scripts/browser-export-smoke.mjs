import { createServer } from "node:http";
import { mkdir, writeFile, access } from "node:fs/promises";
import path from "node:path";
import assert from "node:assert/strict";
import { BundlerInternals } from "@remotion/bundler";
import { openBrowser } from "@remotion/renderer";
import { wav, png } from "../tests/helpers.mjs";

// No .env loading, real login, database connections or AI service calls.
const directory = path.resolve(".data/verification/browser-export");
await mkdir(directory, { recursive: true });
const compiled = await BundlerInternals.esbuild.build({ entryPoints: ["tests/browser-export-entry.jsx"], bundle: true,
  write: false, format: "iife", platform: "browser", target: "es2022",
  define: { "process.env.NODE_ENV": '"production"' }, logLevel: "error" });
const javascript = compiled.outputFiles[0].contents;
const audio = wav(1);
const server = createServer((request, response) => {
  const url = new URL(request.url, "http://localhost");
  if (url.pathname === "/test.js") { response.writeHead(200, { "Content-Type": "text/javascript" }); response.end(javascript); }
  else if (url.pathname.endsWith("/audio.wav")) { response.writeHead(200, { "Content-Type": "audio/wav" }); response.end(audio); }
  else if (url.pathname.endsWith("/image-0.png")) { response.writeHead(200, { "Content-Type": "image/png" }); response.end(png); }
  else if (url.pathname === "/") { response.writeHead(200, { "Content-Type": "text/html" }); response.end('<!doctype html><html><body><script src="/test.js"></script></body></html>'); }
  else { response.writeHead(404); response.end(); }
});
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
// A different port is a different origin. Deliberately omit CORS headers.
const legacyServer = createServer((request, response) => {
  response.writeHead(200, { "Content-Type": "audio/wav", "Content-Length": audio.length });
  response.end(audio);
});
await new Promise(resolve => legacyServer.listen(0, "127.0.0.1", resolve));
let browser;
try {
  const executable = process.argv[2] && process.argv[2] !== "--bundled" ? process.argv[2] : null;
  if (executable) await access(executable);
  browser = await openBrowser("chrome", executable ?
    { browserExecutable: executable, chromeMode: "chrome-for-testing", logLevel: "error" } : { logLevel: "error" });
  const page = await browser.newPage({ context: null, logLevel: "error", indent: false, pageIndex: 0, onBrowserLog: null, onLog: () => {} });
  await page.goto({ url: `http://127.0.0.1:${server.address().port}`, timeout: 30000 });
  const legacy = await page.evaluate(url => window.runLegacyPreviewSmoke(url), `http://127.0.0.1:${legacyServer.address().port}/audio.wav`);
  assert.equal(legacy.corsBlocked, true);
  assert.equal(legacy.nativePlayback, true);
  console.log(JSON.stringify({ legacyPreview: legacy }));
  const result = await page.evaluate(() => window.runExportSmoke());
  const decoded = await page.evaluate(async () => {
    const url = URL.createObjectURL(window.smokeBlob);
    try {
      const video = document.createElement("video");
      video.src = url;
      await new Promise((resolve, reject) => { video.onloadeddata = resolve; video.onerror = () => reject(new Error("MP4 decode failed")); });
      video.currentTime = 0.2;
      await new Promise(resolve => { video.onseeked = resolve; });
      const canvas = document.createElement("canvas");
      canvas.width = video.videoWidth; canvas.height = video.videoHeight;
      canvas.getContext("2d").drawImage(video, 0, 0);
      const context = new OfflineAudioContext(2, 48000, 48000);
      const audio = await context.decodeAudioData(await window.smokeBlob.arrayBuffer());
      const samples = audio.getChannelData(0);
      const audible = samples.some(value => Math.abs(value) > 0.001);
      return { width: video.videoWidth, height: video.videoHeight, duration: video.duration, audible, frame: canvas.toDataURL("image/png").split(",")[1] };
    } finally { URL.revokeObjectURL(url); }
  });
  assert.equal(decoded.width, 720); assert.equal(decoded.height, 1280);
  assert.ok(decoded.duration >= 0.95 && decoded.duration <= 1.1);
  assert.ok(decoded.audible, "Export must preserve non-silent narration");
  await writeFile(path.join(directory, "frame.png"), Buffer.from(decoded.frame, "base64"));
  const bytes = Buffer.from(await page.evaluate(async () => Array.from(new Uint8Array(await window.smokeBlob.arrayBuffer()))));
  assert.equal(bytes.subarray(4, 8).toString(), "ftyp");
  assert.ok(bytes.includes(Buffer.from("avc1")), "MP4 must contain H.264 video");
  assert.ok(bytes.includes(Buffer.from("mp4a")), "MP4 must contain AAC audio");
  const output = path.join(directory, "smoke.mp4");
  await writeFile(output, bytes);
  console.log(JSON.stringify({ ...result, width: decoded.width, height: decoded.height, duration: decoded.duration,
    audible: decoded.audible, video: "H.264", audio: "AAC", output }));
} finally {
  await browser?.close({ silent: true });
  await Promise.all([server, legacyServer].map(item => new Promise(resolve => item.close(resolve))));
}
