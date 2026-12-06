"use client";
import { useContext, useEffect, useRef, useState } from "react";
import SelectTopic from "./_components/SelectTopic";
import SelectStyle from "./_components/SelectStyle";
import SelectDuration from "./_components/SelectDuration";
import { ArrowUpRight, CheckCircle2, Clapperboard, CircleAlert } from "lucide-react";
import s from "@/app/studio.module.css";
import PlayerDialog from "../_components/PlayerDialog";
import { UserDetailContext } from "@/app/_context/UserDetailContext";
import { api } from "@/lib/api";
import { VIDEO_COST } from "@/lib/video-contract.mjs";

const stages = { queued: "Waiting to start", script: "Writing the script", audio: "Recording narration",
  captions: "Creating captions", images: "Creating scene images", render: "Exporting your video", save: "Saving your video", completed: "Your video is ready" };
export default function CreateNew() {
  const [formData, setFormData] = useState({});
  const [job, setJob] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [restoring, setRestoring] = useState(true);
  const [error, setError] = useState("");
  const [playVideo, setPlayVideo] = useState(false);
  const [notice, setNotice] = useState("");
  const { userDetail, setUserDetail } = useContext(UserDetailContext);
  const pending = useRef(null);
  const submitLock = useRef(false);
  const active = job && ["queued", "running"].includes(job.status);

  useEffect(() => {
    let stopped = false;
    let timer;
    const controller = new AbortController();
    async function refresh() {
      try {
        let latest = await api("/api/jobs", { signal: controller.signal });
        if (stopped) return;
        setJob(latest);
        if (latest && ["queued", "running"].includes(latest.status)) {
          latest = await api(`/api/jobs/${latest.id}/advance`, { method: "POST", signal: controller.signal });
          if (stopped) return;
          setJob(latest);
        }
        setUserDetail(await api("/api/account", { signal: controller.signal }));
      } catch (error) { if (!stopped) setError(error.message); }
      finally {
        if (!stopped) { setRestoring(false); timer = setTimeout(refresh, 2000); }
      }
    }
    refresh();
    return () => { stopped = true; clearTimeout(timer); controller.abort(); };
  }, [setUserDetail]);

  async function create() {
    if (submitLock.current) return;
    submitLock.current = true;
    setSubmitting(true); setError("");
    const input = { ...formData, duration: Number.parseInt(formData.duration, 10) };
    const signature = JSON.stringify(input);
    if (pending.current?.signature !== signature) pending.current = { signature, key: crypto.randomUUID() };
    try {
      const next = await api("/api/jobs", { method: "POST", headers: { "Idempotency-Key": pending.current.key }, body: signature });
      setJob(next);
      pending.current = null;
      setUserDetail(await api("/api/account"));
    } catch (error) { setError(error.message); }
    finally { submitLock.current = false; setSubmitting(false); }
  }
  async function retry() {
    if (submitLock.current) return;
    submitLock.current = true;
    setSubmitting(true); setError("");
    try { setJob(await api(`/api/jobs/${job.id}`, { method: "POST" })); setUserDetail(await api("/api/account")); }
    catch (error) { setError(error.message); }
    finally { submitLock.current = false; setSubmitting(false); }
  }
  const onInput = (field, value) => setFormData(previous => ({ ...previous, [field]: value }));
  return <div className={s.page}>
    <div className={s.pageHeading}><div><p className={s.eyebrow}>The studio / Create a film</p>
      <h1 className={s.title}>A small idea. <em>Your next film.</em></h1>
      <p className={s.muted}>You bring the imagination. We bring it to the screen.</p></div></div>
    {error && <p role="alert" className={s.error}>{error}</p>}
    {notice && <p role="status" className={s.muted}>{notice}</p>}
    {restoring && <p role="status" className={s.loading}>Checking your latest film…</p>}
    {job && <section className={s.job} aria-live="polite">
      <h2 className={s.jobHeading}>{job.status === "failed" ? <CircleAlert /> : job.status === "completed" ? <CheckCircle2 /> : <Clapperboard />}
        {job.status === "failed" ? "This film needs another take" : stages[job.stage] || "Working on your film"}</h2>
      {active && <><div className={s.progress} aria-hidden="true">{Object.keys(stages).map((stage, index) =>
        <span key={stage} data-done={index <= Object.keys(stages).indexOf(job.stage)} />)}</div>
        <p className={s.muted}>Keep this page open while your film is created. If you leave, return here to continue from the saved steps.</p></>}
      {job.status === "failed" && <><p className={s.muted}>{job.error}</p><p className={s.muted}>Your credits were refunded. Retrying costs {VIDEO_COST} credits and reuses completed steps.</p>
        <button className={s.secondary} onClick={retry} disabled={submitting || (userDetail?.credits ?? 0) < VIDEO_COST}>Retry film</button></>}
      {job.status === "completed" && job.videoId && <button className={s.secondary} onClick={() => setPlayVideo(true)}>Preview and download <ArrowUpRight aria-hidden="true" /></button>}
    </section>}
    <div className={s.createGrid}>
      <fieldset disabled={!!active || submitting || restoring} className={s.form}>
        <legend className="sr-only">Film settings</legend>
        <SelectTopic onUserSelect={onInput} /><SelectStyle onUserSelect={onInput} /><SelectDuration onUserSelect={onInput} />
      </fieldset>
      <aside className={s.summary}><p className={s.eyebrow}>The final cut</p><h2>Your film, at a glance.</h2>
        <dl><div><dt>Visual style</dt><dd>{formData.imageStyle || "Your choice"}</dd></div>
          <div><dt>Target length</dt><dd>{formData.duration ? `${formData.duration}s` : "Your choice"}</dd></div>
          <div><dt>Format</dt><dd>9:16 portrait</dd></div><div><dt>Narration</dt><dd>English</dd></div>
          <div><dt>Export</dt><dd>MP4 · 720p</dd></div></dl>
        <div className={s.summaryCost}><span>Per film</span><span><strong>{VIDEO_COST}</strong> credits</span></div>
        <button className={s.primary} onClick={create}
          disabled={!!active || submitting || restoring || (userDetail?.credits ?? 0) < VIDEO_COST || (formData.topic?.trim().length ?? 0) < 3 || !formData.duration || !formData.imageStyle}>
          {submitting ? "Submitting…" : active ? "Film in progress" : "Create film"}<ArrowUpRight aria-hidden="true" />
        </button>
        <p className={s.muted}>{userDetail ? `${userDetail.credits} credits available.` : "Loading your balance…"} Failed films are refunded.</p>
        {userDetail && userDetail.credits < VIDEO_COST && <p className={s.muted}>You need {VIDEO_COST} credits to create a film. Credit purchases are not available yet.</p>}
      </aside>
    </div>
    <PlayerDialog playVideo={playVideo} videoId={job?.videoId} onClose={() => setPlayVideo(false)} onDeleted={({ cleanupPending }) => {
      setJob(null);
      setNotice(cleanupPending ? "Film deleted. Some stored files could not be removed, but they are no longer accessible through this app." : "Film deleted.");
    }} />
  </div>;
}
