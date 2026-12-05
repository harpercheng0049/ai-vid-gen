"use client";
import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Player } from "@remotion/player";
import RemotionVideo from "./RemotionVideo";
import { Download } from "lucide-react";
import s from "@/app/studio.module.css";
import { api } from "@/lib/api";
import { FPS, WIDTH, HEIGHT, getDurationFrames } from "@/lib/video-contract.mjs";

export default function PlayerDialog({ playVideo, videoId, onClose }) {
  const [open, setOpen] = useState(false);
  const [video, setVideo] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    setOpen(!!playVideo);
    if (!playVideo || !videoId) return;
    setVideo(null); setError("");
    const controller = new AbortController();
    api(`/api/videos/${videoId}`, { signal: controller.signal }).then(setVideo)
      .catch(error => { if (!controller.signal.aborted) setError(error.message); });
    return () => controller.abort();
  }, [playVideo, videoId]);
  const close = () => { setOpen(false); onClose?.(); };
  return <Dialog open={open} onOpenChange={value => { if (!value) close(); }}>
    <DialogContent className={s.dialog}>
      <DialogHeader><p className={s.eyebrow}>The screening room</p><DialogTitle>Your story, brought to life.</DialogTitle><DialogDescription>Preview your film. Keep it as an MP4.</DialogDescription></DialogHeader>
      {error && <p role="alert" className={s.error}>{error}</p>}
      {!video && !error && <p role="status" className={s.loading}>Preparing your screening…</p>}
      {video && <div className={s.player}><Player component={RemotionVideo} durationInFrames={getDurationFrames(video)}
        compositionWidth={WIDTH} compositionHeight={HEIGHT} fps={FPS} controls inputProps={video}
        style={{ width: "min(100%, 270px, 34vh)", aspectRatio: "9/16" }} /></div>}
      <div className={s.dialogActions}><button className={s.secondary} onClick={close}>Back to studio</button>
        {video?.exportPath && <a className={s.primary} href={video.exportPath} download="ai-video.mp4"><Download aria-hidden="true" />Download MP4</a>}
      </div>
      {video && !video.exportPath && <p className={s.muted}>This older film has no exported MP4. New films include a download.</p>}
    </DialogContent>
  </Dialog>;
}
