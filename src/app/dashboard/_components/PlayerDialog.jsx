"use client";
import { useEffect, useRef, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Player } from "@remotion/player";
import RemotionVideo from "./RemotionVideo";
import { Download } from "lucide-react";
import s from "@/app/studio.module.css";
import { api } from "@/lib/api";
import { FPS, WIDTH, HEIGHT, getDurationFrames } from "@/lib/video-contract.mjs";
import { canExportVideo, exportVideo } from "@/lib/export-video.mjs";

export default function PlayerDialog({ playVideo, videoId, onClose }) {
  const [open, setOpen] = useState(false);
  const [video, setVideo] = useState(null);
  const [error, setError] = useState("");
  const [exporting, setExporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const exportController = useRef(null);
  useEffect(() => {
    setOpen(!!playVideo);
    if (!playVideo || !videoId) return;
    exportController.current?.abort();
    setVideo(null); setError("");
    const controller = new AbortController();
    api(`/api/videos/${videoId}`, { signal: controller.signal }).then(setVideo)
      .catch(error => { if (!controller.signal.aborted) setError(error.message); });
    return () => { controller.abort(); exportController.current?.abort(); };
  }, [playVideo, videoId]);
  const close = () => { exportController.current?.abort(); setOpen(false); onClose?.(); };
  async function download() {
    if (exportController.current) return;
    const controller = new AbortController();
    exportController.current = controller;
    setExporting(true); setProgress(0); setError("");
    try {
      const blob = await exportVideo(video, RemotionVideo, { signal: controller.signal, onProgress: setProgress });
      if (controller.signal.aborted) return;
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url; anchor.download = "ai-video.mp4";
      document.body.appendChild(anchor); anchor.click(); anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (error) {
      if (!controller.signal.aborted) setError(error.message || "Export failed. Please try again.");
    } finally { exportController.current = null; setExporting(false); }
  }
  return <Dialog open={open} onOpenChange={value => { if (!value) close(); }}>
    <DialogContent className={s.dialog}>
      <DialogHeader><p className={s.eyebrow}>The screening room</p><DialogTitle>Your story, brought to life.</DialogTitle><DialogDescription>Preview your film. Keep it as an MP4.</DialogDescription></DialogHeader>
      {error && <p role="alert" className={s.error}>{error}</p>}
      {!video && !error && <p role="status" className={s.loading}>Preparing your screening…</p>}
      {video && !exporting && <div className={s.player}><Player component={RemotionVideo} durationInFrames={getDurationFrames(video)}
        compositionWidth={WIDTH} compositionHeight={HEIGHT} fps={FPS} controls inputProps={video}
        style={{ width: "min(100%, 270px, 34vh)", aspectRatio: "9/16" }} /></div>}
      <div className={s.dialogActions}><button className={s.secondary} onClick={close}>Back to studio</button>
        {video?.exportPath ? <a className={s.primary} href={video.exportPath} download="ai-video.mp4"><Download aria-hidden="true" />Download MP4</a> :
          video && canExportVideo(video) && <button className={s.primary} onClick={download} disabled={exporting}>
            <Download aria-hidden="true" />{exporting ? `Exporting ${progress}%` : "Download MP4"}</button>}
      </div>
      {exporting && <p role="status" className={s.muted}>Exporting on your device: {progress}%. Keep this window open. Closing it cancels the export.</p>}
      {video && !video.exportPath && <p className={s.muted}>{canExportVideo(video)
        ? "MP4 is exported on your device when you download. Use an up-to-date desktop Chrome or Edge."
        : "This older film can be previewed, but its external media is not available for browser export."}</p>}
    </DialogContent>
  </Dialog>;
}
