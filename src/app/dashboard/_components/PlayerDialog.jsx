"use client";
import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Player } from "@remotion/player";
import RemotionVideo from "./RemotionVideo";
import { Button } from "@/components/ui/button";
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
    <DialogContent className="bg-white flex flex-col items-center">
      <DialogHeader><DialogTitle>Your video</DialogTitle><DialogDescription>Preview your video and download an MP4.</DialogDescription></DialogHeader>
      {error && <p role="alert">{error}</p>}
      {!video && !error && <p role="status">Loading…</p>}
      {video && <Player component={RemotionVideo} durationInFrames={getDurationFrames(video)}
        compositionWidth={WIDTH} compositionHeight={HEIGHT} fps={FPS} controls inputProps={video}
        style={{ width: "min(100%, 270px)", aspectRatio: "9/16" }} />}
      <div className="flex gap-4 mt-4"><Button variant="outline" onClick={close}>Close</Button>
        {video?.exportPath && <Button asChild><a href={video.exportPath} download="ai-video.mp4">Download MP4</a></Button>}
      </div>
      {video && !video.exportPath && <p className="text-sm text-gray-500">This older video has no exported MP4. New videos include a download.</p>}
    </DialogContent>
  </Dialog>;
}
