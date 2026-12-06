import { createServer } from "node:http";
import { BundlerInternals } from "@remotion/bundler";
import { openBrowser } from "@remotion/renderer";

// Isolated UI with in-memory API fixtures: never deletes real videos or loads secrets.
const compiled = await BundlerInternals.esbuild.build({ entryPoints: ["tests/browser-delete-entry.jsx"],
  bundle: true, write: false, outfile: "memory.js", format: "iife", platform: "browser", target: "es2022",
  jsx: "automatic", tsconfig: "jsconfig.json", define: { "process.env.NODE_ENV": '"production"' }, logLevel: "error" });
const javascript = compiled.outputFiles.find(file => file.path.endsWith(".js")).contents;
const server = createServer((request, response) => {
  response.setHeader("Content-Type", request.url === "/test.js" ? "text/javascript" : "text/html");
  response.end(request.url === "/test.js" ? javascript : '<!doctype html><html><body><script src="/test.js"></script></body></html>');
});
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
let browser;
try {
  browser = await openBrowser("chrome", { logLevel: "error" });
  const page = await browser.newPage({ context: null, logLevel: "error", indent: false, pageIndex: 0, onBrowserLog: null, onLog: () => {} });
  await page.goto({ url: `http://127.0.0.1:${server.address().port}`, timeout: 30000 });
  console.log(JSON.stringify(await page.evaluate(() => window.runDeleteUiSmoke())));
} finally { await browser?.close({ silent: true }); await new Promise(resolve => server.close(resolve)); }
