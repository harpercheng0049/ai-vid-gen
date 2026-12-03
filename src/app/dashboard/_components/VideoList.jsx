"use client";
import React, { useEffect, useState } from "react";
import { Thumbnail } from "@remotion/player";
import RemotionVideo from "./RemotionVideo";
import PlayerDialog from "./PlayerDialog";
import { FPS, WIDTH, HEIGHT, getDurationFrames } from "@/lib/video-contract.mjs";

function VideoList({ videoList }) {
  const [openPlayDialog, setOpenPlayDialog] = useState(false);
  const [videoId, setVideoId] = useState();
  return (
    <div className="mt-10 flex flex-wrap gap-6 justify-center md:justify-start">
      {videoList?.map((video) => (
        <div
          key={video.id}
          className="cursor-pointer hover:scale-105 transition-all"
          onClick={() => {
            setOpenPlayDialog(Date.now());
            setVideoId(video?.id);
          }}
        >
          <Thumbnail
            component={RemotionVideo}
            compositionWidth={WIDTH}
            compositionHeight={HEIGHT}
            frameToDisplay={Math.min(30, getDurationFrames(video) - 1)}
            durationInFrames={getDurationFrames(video)}
            fps={FPS}
            style={{
              borderRadius: 15,
              width: 250,
              aspectRatio: "9/16",
            }}
            inputProps={{
              ...video,
            }}
          />
        </div>
      ))}
      <PlayerDialog playVideo={openPlayDialog} videoId={videoId} onClose={() => setOpenPlayDialog(false)} />
    </div>
  );
}

export default VideoList;
