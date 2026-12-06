"use client";
import { useState } from "react";
import { Thumbnail } from "@remotion/player";
import { Play } from "lucide-react";
import RemotionVideo from "./RemotionVideo";
import PlayerDialog from "./PlayerDialog";
import { FPS, WIDTH, HEIGHT, getDurationFrames } from "@/lib/video-contract.mjs";
import s from "@/app/studio.module.css";
export default function VideoList({ videoList, onDeleted }) {
  const [openPlayDialog, setOpenPlayDialog] = useState(false);
  const [videoId, setVideoId] = useState();
  return <div className={s.videoGrid}>
    {videoList?.map(video => <button type="button" key={video.id} className={s.videoCard} aria-label={`Play film ${video.id}`}
      onClick={() => { setOpenPlayDialog(Date.now()); setVideoId(video.id); }}>
      <div className={s.thumbnail}><Thumbnail component={RemotionVideo} compositionWidth={WIDTH} compositionHeight={HEIGHT}
        frameToDisplay={Math.min(30, getDurationFrames(video) - 1)} durationInFrames={getDurationFrames(video)} fps={FPS}
        style={{ width: "100%", aspectRatio: "9/16" }} inputProps={video} />
        <span className={s.playBadge}><Play aria-hidden="true" /></span>
      </div>
      <div className={s.videoMeta}><strong>Film {String(video.id).padStart(2, "0")}</strong><span>{Math.round(getDurationFrames(video) / FPS)}s · Portrait</span></div>
    </button>)}
    <PlayerDialog playVideo={openPlayDialog} videoId={videoId} onClose={() => setOpenPlayDialog(false)} onDeleted={onDeleted} />
  </div>;
}
