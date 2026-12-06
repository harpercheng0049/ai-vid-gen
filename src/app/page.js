import Link from "next/link";
import { ArrowDown, ArrowUpRight, ArrowRight, AudioLines, Captions, Clapperboard, Film, Layers3, Sparkles, WandSparkles } from "lucide-react";
import Storyboard from "./_components/Storyboard";
import styles from "./landing.module.css";

export const metadata = {
  title: "AI Vid Gen — Small idea. Big story.",
  description: "Turn an idea into a narrated short video. Create AI visuals, voiceovers and synchronized captions, then download your story as an MP4.",
};

const steps = [
  { number: "01", title: "Start with a spark.", description: "A faraway place. A curious fact. A story you can’t stop thinking about. Give us your idea.", icon: Sparkles, detail: "YOUR IDEA" },
  { number: "02", title: "Make it your own.", description: "Choose a visual style and a target length. AI brings together the script, scenes, voice and captions.", icon: WandSparkles, detail: "YOUR DIRECTION" },
  { number: "03", title: "Let the story out.", description: "Preview your finished video and download an MP4. Your next story is ready for its first audience.", icon: ArrowUpRight, detail: "YOUR NEXT VIDEO" },
];

export default function LandingPage() {
  return (
    <div className={styles.landing}>
      <a className={styles.skipLink} href="#main">Skip to content</a>
      <div className={styles.ambient} aria-hidden="true"><div /><div /></div>
      <header className={styles.header}>
        <Link href="/" className={styles.brand} aria-label="AI Vid Gen home"><span className={styles.brandMark}><Clapperboard size={21} strokeWidth={1.8} /></span>ai vid gen<span className={styles.brandDot}>.</span></Link>
        <nav className={styles.nav} aria-label="Main navigation"><a href="#process">The process</a><a href="#features">What you get</a></nav>
        <Link href="/dashboard" className={styles.studioLink}>Open studio <ArrowUpRight size={17} /></Link>
      </header>
      <main id="main">
        <section className={styles.hero} aria-labelledby="hero-title">
          <div className={styles.heroCopy}>
            <p className={styles.eyebrow}><span className={styles.liveDot} /> A LITTLE IMAGINATION GOES A LONG WAY</p>
            <h1 id="hero-title">Small idea.<br /><span>Big story.</span><svg className={styles.headingSpark} viewBox="0 0 60 60" fill="none" aria-hidden="true"><path d="M30 0v60M0 30h60M9 9l42 42M9 51 51 9" stroke="currentColor" strokeWidth="3" /></svg></h1>
            <p className={styles.intro}>Turn that “what if” into a video.<br />AI visuals, a voice to tell the story, and captions that keep up. All from one idea.</p>
            <div className={styles.heroActions}><Link href="/dashboard/create-new" className={styles.primaryLink}>Create your first video <ArrowUpRight size={20} /></Link><a href="#process" className={styles.textLink}>See the process <ArrowDown size={16} /></a></div>
            <p className={styles.heroNote}><span>YOU BRING THE IDEA.</span> We’ll help with the rest.</p>
          </div>
          <Storyboard />
        </section>
        <div className={styles.capabilityStrip} aria-label="Video creation features"><span className={styles.stripLabel}>FROM FIRST THOUGHT TO FINAL FRAME</span><div><span><Sparkles /> AI-written scripts</span><span><Layers3 /> Original visuals</span><span><AudioLines /> Natural voiceovers</span><span><Captions /> Synced captions</span></div></div>
        <section id="process" className={styles.process} aria-labelledby="process-title">
          <div className={styles.sectionHeading}><div><p className={styles.eyebrow}>LESS EDITING. MORE IMAGINING.</p><h2 id="process-title">From a thought<br />to something <em>worth watching.</em></h2></div><p>You don’t need a production studio.<br />Just a place to start.</p></div>
          <div className={styles.steps}>{steps.map(({ number, title, description, icon: Icon, detail }) => <article key={number} className={styles.step}><div className={styles.stepTop}><span>{number}</span><Icon size={26} strokeWidth={1.3} aria-hidden="true" /></div><h3>{title}</h3><p>{description}</p><span className={styles.stepDetail}>{detail}</span></article>)}</div>
        </section>
        <section id="features" className={styles.features} aria-labelledby="features-title">
          <div className={styles.featureCopy}><p className={styles.eyebrow}>THE WHOLE STORY, IN ONE PLACE</p><h2 id="features-title">A small studio.<br /><em>A lot of possibility.</em></h2><p>From curious explainers to imaginary worlds, bring your idea to life without piecing together five different tools.</p><Link href="/dashboard/create-new" className={styles.textLink}>Make something yours <ArrowRight size={18} /></Link></div>
          <div className={styles.featureGrid}>
            <article><Layers3 aria-hidden="true" /><h3>Find your visual voice</h3><p>Realistic, cartoon, comic, watercolor or GTA-inspired. Pick a style that fits your story.</p></article>
            <article><AudioLines aria-hidden="true" /><h3>Give every scene a voice</h3><p>English narration and timed captions make your story easy to follow.</p></article>
            <article><Film aria-hidden="true" /><h3>Made for the small screen</h3><p>Vertical 9:16 videos, with 15, 30 or 45-second targets. Final length follows your narration.</p></article>
            <article><ArrowUpRight aria-hidden="true" /><h3>Ready to take with you</h3><p>Preview in your library, then download your finished video as an MP4.</p></article>
          </div>
        </section>
        <section className={styles.finalCta} aria-labelledby="cta-title"><div><p className={styles.eyebrow}>DON’T LEAVE IT AS A WHAT IF.</p><h2 id="cta-title">Your next story<br />starts with <em>you.</em></h2><Link href="/dashboard/create-new" className={styles.darkLink}>Let’s make a video <ArrowUpRight size={20} /></Link></div><svg className={styles.ctaStar} viewBox="0 0 200 200" fill="none" aria-hidden="true"><path d="M100 0v200M0 100h200M29 29l142 142M29 171 171 29M62 8l76 184M8 62l184 76M8 138 192 62M62 192 138 8" stroke="currentColor" strokeWidth="12" /></svg></section>
      </main>
      <footer className={styles.footer}><Link href="/" className={styles.brand}>ai vid gen<span className={styles.brandDot}>.</span></Link><p>An independent project. Built for a little creative curiosity.</p><a href="#main">Back to top <ArrowUpRight size={15} /></a></footer>
    </div>
  );
}
