"use client";
import React from "react";
import { AbsoluteFill, Sequence, Img, Html5Audio, useRemotionEnvironment, useCurrentFrame, interpolate } from "remotion";
import { Audio } from "@remotion/media";
import { FPS, getSceneFrames } from "../../../lib/video-contract.mjs";

export default function RemotionVideo(props) {
  const frame = useCurrentFrame();
  const { isRendering } = useRemotionEnvironment();
  const { script, imageList, audioFileUrl, captions } = props;
  if (!script?.length || !captions?.length || !imageList?.length || !audioFileUrl) return null;
  const scenes = getSceneFrames(props);
  const ms = frame / FPS * 1000;
  const index = captions.findIndex(word => ms >= word.start && ms < word.end);
  const groupStart = Math.floor(Math.max(0, index) / 5) * 5;
  const words = index < 0 ? [] : captions.slice(groupStart, groupStart + 5);
  return <AbsoluteFill style={{ backgroundColor: "#111827" }}>
    {imageList.map((src, i) => {
      const scene = scenes[i];
      const scale = interpolate(frame, [scene.from, scene.from + scene.durationInFrames], [1, 1.08], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
      return <Sequence key={i} from={scene.from} durationInFrames={scene.durationInFrames}>
        <Img src={src} style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${scale})` }} />
      </Sequence>;
    })}
    <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", padding: "0 36px 120px" }}>
      {words.length > 0 && <div style={{ color: "white", backgroundColor: "rgba(0,0,0,.72)", borderRadius: 16,
        padding: "16px 24px", fontFamily: "Arial, sans-serif", fontSize: 42, fontWeight: 700, lineHeight: 1.3, textAlign: "center" }}>
        {words.map((word, i) => <span key={i} style={{ color: groupStart + i === index ? "#fde047" : "white" }}>{word.text}{" "}</span>)}
      </div>}
    </AbsoluteFill>
    {/* Legacy external audio can play natively without fetch/CORS access.
        Browser exports still need the WebCodecs-compatible Audio component. */}
    {!isRendering && /^(https?:)?\/\//i.test(audioFileUrl)
      ? <Html5Audio src={audioFileUrl} useWebAudioApi={false} pauseWhenBuffering />
      : <Audio src={audioFileUrl} />}
  </AbsoluteFill>;
}
