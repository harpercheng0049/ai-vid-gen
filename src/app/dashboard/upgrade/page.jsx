"use client";
import { useContext } from "react";
import Link from "next/link";
import { ArrowUpRight, Clapperboard, RotateCcw, Sparkles } from "lucide-react";
import { UserDetailContext } from "@/app/_context/UserDetailContext";
import { VIDEO_COST } from "@/lib/video-contract.mjs";
import s from "@/app/studio.module.css";
export default function CreditsPage() {
  const { userDetail } = useContext(UserDetailContext);
  const credits = userDetail?.credits;
  return <div className={s.page}>
    <div className={s.pageHeading}><div><p className={s.eyebrow}>The studio / Credits</p>
      <h1 className={s.title}>Room for <em>your next idea.</em></h1><p className={s.muted}>A clear view of your balance and how it works.</p></div></div>
    <div className={s.creditsGrid}>
      <section className={s.balance}><h2 className={s.eyebrow}>Available credits</h2>
        <div className={s.balanceNumber}>{credits ?? "—"}</div><p>credits in your studio</p>
        <p style={{ marginTop: 20 }}>{credits == null ? "Loading your balance…" : `Enough for ${Math.floor(credits / VIDEO_COST)} new film${Math.floor(credits / VIDEO_COST) === 1 ? "" : "s"} at ${VIDEO_COST} credits each.`}</p>
        <Link href="/dashboard/create-new" className={s.secondary}>Open the creator <ArrowUpRight aria-hidden="true" /></Link>
      </section>
      <section className={s.infoCard}><h2>A little clarity.</h2>
        <div className={s.infoRow}><Clapperboard aria-hidden="true" /><div><h3>{VIDEO_COST} credits per film</h3><p className={s.muted}>Includes your script, narration, scene images, captions and MP4 export.</p></div></div>
        <div className={s.infoRow}><RotateCcw aria-hidden="true" /><div><h3>Failed films are refunded</h3><p className={s.muted}>A retry uses {VIDEO_COST} credits and picks up from completed steps.</p></div></div>
        <div className={s.infoRow}><Sparkles aria-hidden="true" /><div><h3>An independent project</h3><p className={s.muted}>Credit purchases and paid subscriptions are not available yet. These credits are for this app; external AI services have their own usage limits and billing.</p></div></div>
      </section>
    </div>
  </div>;
}
