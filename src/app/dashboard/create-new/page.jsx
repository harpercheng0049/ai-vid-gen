"use client";
import { useContext, useEffect, useRef, useState } from "react";
import SelectTopic from "./_components/SelectTopic";
import SelectStyle from "./_components/SelectStyle";
import SelectDuration from "./_components/SelectDuration";
import { Button } from "@/components/ui/button";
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
        const latest = await api("/api/jobs", { signal: controller.signal });
        if (stopped) return;
        setJob(latest);
        setUserDetail(await api("/api/account", { signal: controller.signal }));
      } catch (error) { if (!stopped) setError(error.message); }
      finally {
        if (!stopped) { setRestoring(false); timer = setTimeout(refresh, 3000); }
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
  return <div className="p-5 md:p-10 mt-10">
    <h2 className="font-medium text-3xl text-center">Create New</h2>
    {error && <p role="alert" className="my-4 text-red-600">{error}</p>}
    {restoring && <p role="status">Checking your latest video…</p>}
    {job && <div className="my-6 rounded-lg border p-5" aria-live="polite">
      <p>{job.status === "failed" ? job.error : stages[job.stage] || "Working on your video"}</p>
      {active && <p className="text-sm text-gray-500 mt-2">You can leave this page and return later. Your progress is saved.</p>}
      {job.status === "failed" && <><p className="text-sm my-2">Your credits were refunded. Retrying costs 10 credits and reuses completed steps.</p>
        <Button onClick={retry} disabled={submitting || (userDetail?.credits ?? 0) < VIDEO_COST}>Retry</Button></>}
      {job.status === "completed" && <Button className="mt-3" onClick={() => setPlayVideo(true)}>Preview and download</Button>}
    </div>}
    <fieldset disabled={!!active || submitting || restoring} className="mt-5 p-5 shadow-md disabled:opacity-60">
      <SelectTopic onUserSelect={onInput} />
      <SelectStyle onUserSelect={onInput} />
      <SelectDuration onUserSelect={onInput} />
      <p className="text-sm mt-5">Each video costs 10 credits. Failed jobs are refunded.</p>
      <Button className="mt-5 w-full bg-indigo-500 text-white" onClick={create}
        disabled={!!active || submitting || restoring || (userDetail?.credits ?? 0) < VIDEO_COST || !formData.topic || !formData.duration || !formData.imageStyle}>
        {submitting ? "Submitting…" : "Create Video"}
      </Button>
    </fieldset>
    <PlayerDialog playVideo={playVideo} videoId={job?.videoId} onClose={() => setPlayVideo(false)} />
  </div>;
}
