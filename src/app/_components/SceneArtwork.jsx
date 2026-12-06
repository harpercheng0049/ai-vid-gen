// Inline vector artwork renders with the page: no image fetch or decoding delay.
export default function SceneArtwork({ scene, id }) {
  const palettes = { desert: ["#292c3a", "#a45a43", "#efac65"], lunar: ["#081320", "#204a69", "#739797"], forest: ["#102f32", "#47746a", "#bdd198"] };
  const colors = palettes[scene];
  return <svg viewBox="0 0 360 560" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id={`${id}-sky`} x2="0" y2="1"><stop stopColor={colors[0]} /><stop offset=".65" stopColor={colors[1]} /><stop offset="1" stopColor={colors[2]} /></linearGradient>
      <linearGradient id={`${id}-ground`} x2=".7" y2="1"><stop stopColor={scene === "desert" ? "#c67b50" : colors[1]} /><stop offset="1" stopColor={colors[0]} /></linearGradient>
      <radialGradient id={`${id}-sun`}><stop stopColor="#fff5c5" /><stop offset=".8" stopColor={scene === "desert" ? "#ffcc89" : "#d4e7d9"} /><stop offset="1" stopColor={scene === "desert" ? "#f4ac6e" : "#b4d2d0"} /></radialGradient>
      <linearGradient id={`${id}-shade`} x2="0" y2="1"><stop offset=".3" stopColor="#090e13" stopOpacity="0" /><stop offset="1" stopColor="#090e13" stopOpacity=".9" /></linearGradient>
    </defs>
    <path fill={`url(#${id}-sky)`} d="M0 0h360v560H0z" />
    <g fill="#fdf1cf" opacity=".6"><circle cx="45" cy="57" r="1" /><circle cx="112" cy="104" r=".7" /><circle cx="280" cy="43" r="1.4" /><circle cx="324" cy="119" r=".8" /><circle cx="202" cy="30" r=".7" /><circle cx="72" cy="164" r="1.2" /><circle cx="294" cy="186" r=".8" /></g>
    {scene === "desert" && <>
      <circle cx="201" cy="184" r="67" fill="#eda371" opacity=".13" /><circle cx="201" cy="184" r="54" fill={`url(#${id}-sun)`} />
      <path d="m0 321 46-37 47 20 65-42 57 32 63-12 82 42v236H0Z" fill="#79524a" /><path d="M0 409c87-59 155-80 241-60 47 11 87 5 119-23v234H0Z" fill={`url(#${id}-ground)`} />
      <path d="M52 391 69 226l14-27 25 3 14 33 8 146Z" fill="#523d39" /><path d="m83 199 25 3 14 33 8 146-29-31Z" fill="#996248" /><path d="m241 367 9-111 18-23 25 12 20 113Z" fill="#533e3b" /><path d="m268 233 25 12 20 113-23-9Z" fill="#ac704e" />
      <path d="M0 438c96-76 172 36 360-51v173H0Z" fill="#9a5e43" /><path d="M0 471c116-89 186 6 360-55v144H0Z" fill="#624535" /><path d="M0 508c89-65 176-4 360-65v117H0Z" fill="#3b3430" />
      <path d="m172 390 8-15 6 1 6 20-7 1-1 17h-5l-2-16-8-1Z" fill="#20292c" /><circle cx="182" cy="372" r="4" fill="#20292c" /><path d="m184 414 65 37" stroke="#3f3430" strokeWidth="3" opacity=".4" />
    </>}
    {scene === "lunar" && <>
      <circle cx="185" cy="196" r="86" fill="#a6cbc6" opacity=".08" /><circle cx="185" cy="196" r="65" fill={`url(#${id}-sun)`} />
      <ellipse cx="165" cy="168" rx="18" ry="12" fill="#90b0af" opacity=".25" /><circle cx="209" cy="211" r="21" fill="#719795" opacity=".18" /><circle cx="157" cy="211" r="7" fill="#7c9e9e" opacity=".2" />
      <path d="m0 373 49-36 41 14 55-69 49 81 45-28 51 37 70-23v211H0Z" fill="#547a80" /><path d="m91 351 54-69-10 77 59 4-28 29Z" fill="#2c5367" /><path d="M0 408c108-52 180 2 360-31v183H0Z" fill="#244253" /><path d="M0 456c142-73 220 22 360-26v130H0Z" fill="#172d3c" />
      <path d="m184 413-2-22h16l-1 22-6 1-1 14h-4l-1-14Z" fill="#c5d7c8" /><circle cx="190" cy="386" r="7" fill="#c5d7c8" /><path d="m198 398 14-11" stroke="#c5d7c8" strokeWidth="4" /><path d="M213 385v42" stroke="#c5d7c8" strokeWidth="2" /><path d="m214 385 19 3-2 9-17-3Z" fill="#dc9b66" />
    </>}
    {scene === "forest" && <>
      <circle cx="174" cy="201" r="64" fill={`url(#${id}-sun)`} opacity=".8" /><path d="M0 344Q87 281 184 341t176-1v220H0Z" fill="#547b67" /><path d="M0 389q89-60 180-17t180-8v196H0Z" fill="#30594e" /><path d="M170 348c-81 58 70 88-2 127l-56 85h130l-31-83c-75-32 29-84-41-129Z" fill="#99b6a0" opacity=".6" />
      <g fill="#173d38"><path d="m47 89-55 251h38L0 418h104l-30-78h30Z" /><path d="m310 122-53 231h29l-31 83h106l-31-83h26Z" /></g><g fill="#0b292b"><path d="M16 58 0 139v372h58L26 395h29L28 258h21Z" /><path d="m356 37-52 233h29l-27 133h30l-39 132h63V37Z" /></g><path d="m181 407 5-17h8l6 17-9 2-1 20h-5l-1-21Z" fill="#dfae72" /><circle cx="190" cy="386" r="5" fill="#dfae72" />
    </>}
    <path fill={`url(#${id}-shade)`} d="M0 0h360v560H0z" />
  </svg>;
}
