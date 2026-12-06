import "./env.mjs";
import { mkdir, writeFile } from "node:fs/promises";
import { renderVideo } from "../src/server/render.mjs";
import { wav, png } from "../tests/helpers.mjs";
await mkdir(".data/verification", { recursive: true });
const props = { script: [{ ContentText: "Hello world.", imagePrompt: "Test" }],
  imageList: [`data:image/png;base64,${png.toString("base64")}`], audioFileUrl: `data:audio/wav;base64,${wav(1).toString("base64")}`,
  captions: [{ text: "Hello", start: 0, end: 450 }, { text: "world", start: 450, end: 1000 }], durationSeconds: 1, sceneTimings: [{ start: 0, end: 1 }] };
const bytes = await renderVideo(props, "smoke");
if (bytes.subarray(4, 8).toString() !== "ftyp") throw new Error("Renderer did not produce an MP4.");
await writeFile(".data/verification/smoke.mp4", bytes);
console.log(JSON.stringify({ rendered: true, bytes: bytes.length, output: ".data/verification/smoke.mp4" }));
