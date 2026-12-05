"use client";
import { ArrowUpRight, Film, Plus, Coins } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import s from "@/app/studio.module.css";
export default function SideNav({ onLinkClick }) {
  const pathname = usePathname();
  const links = [
    { name: "Your films", path: "/dashboard", icon: Film },
    { name: "Create a film", path: "/dashboard/create-new", icon: Plus },
    { name: "Credits", path: "/dashboard/upgrade", icon: Coins },
  ];
  return <nav className={s.nav} aria-label="Studio navigation">
    <p className={s.eyebrow}>Your workspace</p>
    {links.map(({ name, path, icon: Icon }) => <Link key={path} href={path} onClick={onLinkClick}
      className={s.navLink} aria-current={pathname === path ? "page" : undefined}><Icon aria-hidden="true" />{name}</Link>)}
    <div className={s.navNote}><strong>Make something<br />worth watching.</strong><p>A little imagination.<br />A story that is yours.</p>
      <Link href="/" onClick={onLinkClick} className={s.navLink} style={{ paddingLeft: 0, marginTop: 12 }}>Back to home <ArrowUpRight aria-hidden="true" /></Link>
    </div>
  </nav>;
}
