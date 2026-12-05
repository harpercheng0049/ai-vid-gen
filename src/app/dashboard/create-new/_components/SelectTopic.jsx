"use client";
import { useState } from "react";
import s from "@/app/studio.module.css";
export default function SelectTopic({ onUserSelect }) {
  const options = ["Custom Prompt", "Random AI Story", "Scary Story", "Historical Facts", "Bedtime Story", "Motivational", "Fun Facts"];
  const [selectedOption, setSelectedOption] = useState("");
  const [prompt, setPrompt] = useState("");
  return <section className={s.formSection}>
    <div className={s.fieldHeading}><span className={s.step}>01</span><div><h2><label htmlFor="film-topic">Start with a story</label></h2><p className={s.muted}>Choose a theme, or tell us what is on your mind.</p></div></div>
    <select id="film-topic" className={s.input} value={selectedOption} onChange={e => {
      setSelectedOption(e.target.value); onUserSelect("topic", e.target.value === "Custom Prompt" ? prompt : e.target.value);
    }}><option value="" disabled>Choose your topic</option>{options.map(item => <option key={item}>{item}</option>)}</select>
    {selectedOption === "Custom Prompt" && <><label htmlFor="film-prompt" className="sr-only">Your story idea</label>
      <textarea id="film-prompt" className={s.input} maxLength={500} value={prompt} onChange={e => { setPrompt(e.target.value); onUserSelect("topic", e.target.value); }}
        placeholder="A small robot discovers the first flower on the moon…" /><p className={s.muted}>{prompt.length}/500 characters · At least 3 characters</p></>}
  </section>;
}
