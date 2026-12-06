"use client";
import { useContext } from "react";
import Link from "next/link";
import { Clapperboard, Coins } from "lucide-react";
import { UserButton } from "@clerk/nextjs";
import { UserDetailContext } from "@/app/_context/UserDetailContext";
import s from "@/app/studio.module.css";
import { clerkAppearance } from "@/app/_components/clerkAppearance";
export default function Header({ menuTrigger }) {
  const { userDetail } = useContext(UserDetailContext);
  return <header className={s.header}>
    <Link href="/" className={s.brand} aria-label="AI Vid Gen home"><Clapperboard aria-hidden="true" /><span>ai vid gen<b>.</b></span></Link>
    <div className={s.headerActions}>
      <Link href="/dashboard/upgrade" className={s.creditPill}><Coins aria-hidden="true" />{userDetail?.credits ?? "—"} credits</Link>
      <UserButton appearance={clerkAppearance} />{menuTrigger}
    </div>
  </header>;
}
