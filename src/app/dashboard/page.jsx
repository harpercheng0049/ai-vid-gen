"use client";
import { useEffect, useState } from "react";
import EmptyState from "./_components/EmptyState";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { api } from "@/lib/api";
import { useUser } from "@clerk/nextjs";
import VideoList from "./_components/VideoList";
import SceneArtwork from "@/app/_components/SceneArtwork";
import s from "@/app/studio.module.css";
export default function Dashboard() {
  const [videoList, setVideoList] = useState([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);
  const { user } = useUser();
  useEffect(() => {
    if (!user?.id) return;
    const controller = new AbortController();
    api("/api/videos", { signal: controller.signal }).then(setVideoList)
      .catch(error => { if (!controller.signal.aborted) setError(error.message); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [user?.id]);
  return <div className={s.page}>
    <div className={s.pageHeading}><div><p className={s.eyebrow}>The studio / Your collection</p>
      <h1 className={s.title}>Your ideas, <em>in motion.</em></h1>
      <p className={s.muted}>A home for every story you bring to life.</p></div>
      <Link href="/dashboard/create-new" className={s.primary}>Create a film <ArrowUpRight aria-hidden="true" /></Link>
    </div>
    <div className={s.banner}><div className={s.bannerCopy}><p className={s.eyebrow}>From a spark to a story</p>
      <h2>What will you make next?</h2><p className={s.muted}>An idea, a visual style, a little AI magic.<br />Your next short film starts here.</p>
    </div><div className={s.bannerArt}><SceneArtwork scene="lunar" id="library-lunar" /></div></div>
    <div className={s.sectionHeading}><h2>Your films</h2><span>{loading ? "Loading collection" : `${videoList.length} film${videoList.length === 1 ? "" : "s"}`}</span></div>
    {loading && <p role="status" className={s.loading}>Gathering your stories…</p>}
    {error && <p role="alert" className={s.error}>{error}</p>}
    {!loading && !error && videoList.length === 0 && <EmptyState />}
    {notice && <p role="status" className={s.muted}>{notice}</p>}
    <VideoList videoList={videoList} onDeleted={({ id, cleanupPending }) => {
      setVideoList(current => current.filter(video => video.id !== id));
      setNotice(cleanupPending ? "Film deleted. Some stored files could not be removed, but they are no longer accessible through this app." : "Film deleted.");
    }} />
  </div>;
}
