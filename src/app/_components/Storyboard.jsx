"use client";
import { useState } from "react";
import { ArrowUpRight, AudioLines, Pause, Play, Sparkles } from "lucide-react";
import SceneArtwork from "./SceneArtwork";
import styles from "../landing.module.css";

const scenes = [
  { id: "desert", label: "The unknown", title: <>Somewhere,<br />a new story begins.</>, color: "#ffb584", time: "00:01" },
  { id: "lunar", label: "A little wonder", title: <>Even the moon<br />has room for a dream.</>, color: "#b5d9de", time: "00:06" },
  { id: "forest", label: "The quiet escape", title: <>Take the path<br />that calls to you.</>, color: "#b9d2ab", time: "00:11" },
];

export default function Storyboard() {
  const [selected, setSelected] = useState(0);
  const [paused, setPaused] = useState(false);
  const current = scenes[selected];
  return <div className={`${styles.storyboard} ${paused ? styles.paused : ""}`} aria-label="Interactive storyboard illustration">
    <div className={styles.orbit} aria-hidden="true" /><div className={styles.orbitInner} aria-hidden="true" />
    <span className={styles.sceneIndex}>A WORLD INSIDE EVERY IDEA</span>
    <div className={`${styles.backCard} ${styles.backLeft}`} aria-hidden="true"><SceneArtwork scene="lunar" id="back-lunar" /><span>THE NEXT FRONTIER</span></div>
    <div className={`${styles.backCard} ${styles.backRight}`} aria-hidden="true"><SceneArtwork scene="forest" id="back-forest" /><span>WANDER A LITTLE</span></div>
    <div className={styles.mainCard} style={{ "--scene-accent": current.color }}>
      {scenes.map((scene, i) => <div key={scene.id} className={`${styles.artwork} ${selected === i ? styles.activeArtwork : ""}`} aria-hidden="true"><SceneArtwork scene={scene.id} id={`front-${scene.id}`} /></div>)}
      <div className={styles.cardTop}><span><span /> STORYBOARD DEMO</span><span>9:16</span></div>
      <div className={styles.cardCaption} aria-live="polite"><p>{current.label}</p><h2>{current.title}</h2></div>
      <div className={styles.cardBottom}><AudioLines size={18} /><span>{current.time}</span><div className={styles.progressTrack}><span style={{ width: `${(selected + 1) * 100 / 3}%` }} /></div><span>00:15</span></div>
    </div>
    <div className={styles.ideaNote}><span className={styles.noteIcon}><Sparkles size={17} /></span><div><span>THE FIRST SPARK</span><p>“What lies beyond the ordinary?”</p></div><ArrowUpRight size={16} /></div>
    <div className={styles.storyControls}><div className={styles.sceneButtons} role="group" aria-label="Choose a storyboard scene">{scenes.map((scene, i) => <button key={scene.id} type="button" aria-pressed={selected === i} aria-label={`Show scene ${i + 1}: ${scene.label}`} onClick={() => setSelected(i)}><span />0{i + 1}</button>)}</div><button type="button" className={styles.motionButton} aria-label={paused ? "Resume artwork motion" : "Pause artwork motion"} aria-pressed={paused} onClick={() => setPaused(!paused)}>{paused ? <Play size={13} /> : <Pause size={13} />}</button></div>
    <p className={styles.storyHint}>THREE SCENES. ENDLESS POSSIBILITIES.</p>
  </div>;
}
