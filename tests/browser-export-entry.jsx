import RemotionVideo from "../src/app/dashboard/_components/RemotionVideo";
import { exportVideo } from "../src/lib/export-video.mjs";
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
