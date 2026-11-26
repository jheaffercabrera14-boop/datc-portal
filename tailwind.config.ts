import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        forest: "#386641", leaf: "#6A994E", rose: "#BC4749", straw: "#F2E8CF",
        slate: { ink: "#181D18" }, paper: "#FAF9F6",
      },
      fontFamily: { display: ["var(--font-display)", "Georgia", "serif"], sans: ["var(--font-sans)", "system-ui", "sans-serif"] },
      borderRadius: { card: "10px" },
    },
  },
  plugins: [],
};
export default config;
