"use client";
import Image from "next/image";
import s from "@/app/studio.module.css";
export default function SelectStyle({ onUserSelect }) {
  const options = [
    { name: "Realistic", image: "realstic-img.png" }, { name: "Cartoon", image: "cartoon-img.png" },
    { name: "Comic", image: "comic-img.png" }, { name: "WaterColor", label: "Watercolor", image: "water-color-img.png" },
    { name: "GTA", image: "gta-img.png" },
  ];
  return <section className={s.formSection} aria-labelledby="style-heading">
    <div className={s.fieldHeading}><span className={s.step}>02</span><div><h2 id="style-heading">Set the visual mood</h2><p className={s.muted}>One story. Five ways to see it.</p></div></div>
    <div className={s.styleGrid} role="radiogroup" aria-labelledby="style-heading">
      {options.map(item => <label className={s.styleOption} key={item.name}>
        <input type="radio" name="film-style" value={item.name} onChange={() => onUserSelect("imageStyle", item.name)} />
        <span className={s.styleImage}><Image alt="" src={`/style-images/${item.image}`} fill sizes="(max-width: 760px) 25vw, 150px" /></span>
        <span className={s.styleLabel}>{item.label || item.name}</span>
      </label>)}
    </div>
  </section>;
}
