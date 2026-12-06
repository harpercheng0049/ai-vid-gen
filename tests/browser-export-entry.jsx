import RemotionVideo from "../src/app/dashboard/_components/RemotionVideo";
import { exportVideo } from "../src/lib/export-video.mjs";
import React from "react";
import { createRoot } from "react-dom/client";
import { Player } from "@remotion/player";

window.runLegacyPreviewSmoke = async (audioFileUrl) => {
  let corsBlocked = false;
  try { await fetch(audioFileUrl); } catch { corsBlocked = true; }
  if (!corsBlocked) throw new Error("Fixture must reject cross-origin fetch");
  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  try {
    root.render(<Player component={RemotionVideo} durationInFrames={30} fps={30}
      compositionWidth={720} compositionHeight={1280} controls inputProps={{
        script: [{ ContentText: "Legacy audio" }], imageList: ["/image-0.png"], audioFileUrl,
        captions: [{ text: "Legacy", start: 0, end: 1000 }], durationSeconds: 1,
        sceneTimings: [{ start: 0, end: 1 }],
      }} />);
    const deadline = Date.now() + 10000;
    let audio;
    while (Date.now() < deadline) {
      audio = [...host.querySelectorAll("audio")].find(element => element.currentSrc === audioFileUrl);
      if (audio?.error) throw new Error("Legacy audio failed to load");
      if (audio?.readyState >= 2) break;
      await new Promise(resolve => setTimeout(resolve, 50));
    }
    if (!audio || audio.readyState < 2) throw new Error("Legacy preview did not load native audio");
    audio.muted = true;
    await audio.play();
    await new Promise(resolve => setTimeout(resolve, 150));
    if (audio.currentTime <= 0) throw new Error("Legacy audio did not advance");
    return { corsBlocked, nativePlayback: true };
  } finally { root.unmount(); host.remove(); }
};

// Only bundled by the isolated smoke test; never part of the deployed website.
window.runExportSmoke = async () => {
  const id = "00000000-0000-4000-8000-000000000000";
  const video = { script: [{ ContentText: "Hello world.", imagePrompt: "Test" }],
    imageList: [`/api/media/${id}/image-0.png`], audioFileUrl: `/api/media/${id}/audio.wav`,
    captions: [{ text: "Hello", start: 0, end: 450 }, { text: "world", start: 450, end: 1000 }],
    durationSeconds: 1, sceneTimings: [{ start: 0, end: 1 }] };
  window.smokeBlob = await exportVideo(video, RemotionVideo);
  return { bytes: window.smokeBlob.size, type: window.smokeBlob.type };
};
