import { Clapperboard, ArrowUpRight } from "lucide-react";
import Link from "next/link";
import s from "@/app/studio.module.css";
export default function EmptyState() {
  return <div className={s.empty}><Clapperboard aria-hidden="true" />
    <h2>Every filmmaker starts with an idea.</h2><p className={s.muted}>Your collection is a blank canvas. Give your first story a little motion.</p>
    <Link href="/dashboard/create-new" className={s.primary}>Make your first film <ArrowUpRight aria-hidden="true" /></Link>
  </div>;
}
