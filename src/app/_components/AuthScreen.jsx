import Link from "next/link";
import { Clapperboard } from "lucide-react";
import SceneArtwork from "./SceneArtwork";
import s from "@/app/studio.module.css";
export default function AuthScreen({ children, signup = false }) {
  return <main className={s.authPage}>
    <section className={s.authStory}>
      <div className={s.authArt}><SceneArtwork scene="desert" id="auth-desert" /></div>
      <Link href="/" className={s.brand} aria-label="AI Vid Gen home"><Clapperboard aria-hidden="true" /><span>ai vid gen<b>.</b></span></Link>
      <div><h1>Small idea.<br /><em>Big story.</em></h1><p className={s.muted}>Turn a spark of imagination into a short film. Your next story is waiting.</p></div>
    </section>
    <section className={s.authPanel}><div className={s.authInner}>
      <div className={s.authIntro}><p className={s.eyebrow}>Your creative corner</p><h2>{signup ? "Every story starts somewhere." : "Back for your next story."}</h2></div>
      {children}<p className={s.authFooter}>A little imagination goes a long way.</p>
    </div></section>
  </main>;
}
