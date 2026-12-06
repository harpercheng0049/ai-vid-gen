import { spawn } from "node:child_process";
import assert from "node:assert/strict";
import "./env.mjs";
const port = 3212;
const child = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--hostname", "localhost", "--port", String(port)], { windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
let logs = "";
child.stderr.on("data", data => { logs += data.toString(); });
const deadline = setTimeout(() => child.kill(), 60000);
try {
  await new Promise((resolve, reject) => {
    child.stdout.on("data", data => { if (data.toString().includes("Ready")) resolve(); });
    child.once("exit", () => reject(new Error("Server exited before startup.")));
  });
  const cases = [["/", "GET", 200], ["/sign-in", "GET", 200], ["/sign-up", "GET", 200], ["/api/account", "GET", 401], ["/api/videos/1", "GET", 401],
    ["/api/videos/1", "DELETE", 401], ["/api/jobs", "POST", 401], ["/api/jobs/00000000-0000-4000-8000-000000000000/advance", "POST", 401],
    ["/api/media/00000000-0000-4000-8000-000000000000/video.mp4", "GET", 401]];
  for (const [route, method, expected] of cases) {
    const response = await fetch(`http://localhost:${port}${route}`, { method, redirect: "manual", signal: AbortSignal.timeout(10000) });
    assert.equal(response.status, expected, `${method} ${route}`);
    assert.equal(response.headers.get("x-content-type-options"), "nosniff");
    assert.equal(response.headers.get("x-frame-options"), "DENY");
    assert.match(response.headers.get("content-security-policy") || "", /frame-ancestors 'none'/);
    assert.equal(response.headers.get("referrer-policy"), "strict-origin-when-cross-origin");
    assert.equal(response.headers.get("x-powered-by"), null);
    console.log(JSON.stringify({ method, route, status: response.status }));
  }
} catch (error) {
  console.error("HTTP smoke test failed", { type: error.name, message: error.message });
  for (const [name, value] of Object.entries(process.env)) if (/KEY|TOKEN|SECRET|DATABASE/.test(name) && value?.length > 8) logs = logs.split(value).join("[REDACTED]");
  console.error(logs.replace(/https?:\/\/\S+/g, "[URL]").slice(-3000));
  process.exitCode = 1;
} finally { clearTimeout(deadline); child.kill(); }
