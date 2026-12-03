import nextVitals from "eslint-config-next/core-web-vitals";
export default [
  { ignores: [".next/**", "node_modules/**", ".data/**", "coverage/**"] },
  ...nextVitals,
  { files: ["**/*.{js,jsx,mjs}"], rules: {
    // Existing components intentionally load external data in effects.
    "react-hooks/set-state-in-effect": "off",
  } },
];
