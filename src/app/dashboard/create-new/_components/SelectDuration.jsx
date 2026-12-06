import s from "@/app/studio.module.css";
export default function SelectDuration({ onUserSelect }) {
  return <section className={s.formSection} aria-labelledby="duration-heading">
    <div className={s.fieldHeading}><span className={s.step}>03</span><div><h2 id="duration-heading">Give it a little time</h2><p className={s.muted}>Choose a target length. The final timing follows the narration.</p></div></div>
    <div className={s.durationGrid} role="radiogroup" aria-labelledby="duration-heading">{[15, 30, 45].map(seconds =>
      <label key={seconds} className={s.durationOption}><input type="radio" name="film-duration" value={seconds}
        onChange={() => onUserSelect("duration", String(seconds))} /><span>{seconds} seconds</span></label>)}</div>
  </section>;
}
