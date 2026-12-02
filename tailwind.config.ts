import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        faajji: {
          950: "#050b18",
          900: "#091428",
          850: "#0d1c38",
          800: "#13284f",
          700: "#1d3d75",
          600: "#2563eb",
          500: "#3b82f6",
          400: "#60a5fa",
          300: "#93c5fd",
          cyan: "#00d2ff",
          accent: "#38bdf8",
        },
        primary: "#001f3f",
        primaryLight: "#003366",
        accent: "#00cffe",
      },
      // Consistent border radii for a premium look
      borderRadius: {
        DEFAULT: "0.5rem", // 8px
        sm: "0.375rem", // 6px
        lg: "0.75rem", // 12px
      },
      // Subtle shadows for depth
      boxShadow: {
        xs: "0 1px 2px rgba(0,0,0,0.05)",
        sm: "0 1px 3px rgba(0,0,0,0.1)",
        DEFAULT: "0 1px 4px rgba(0,0,0,0.1)",
        md: "0 4px 6px rgba(0,0,0,0.1)",
        lg: "0 10px 15px rgba(0,0,0,0.1)",
        xl: "0 20px 25px rgba(0,0,0,0.15)",
      },
      // Typography scale – responsive
      fontSize: {
        xs: ["0.75rem", { lineHeight: "1rem" }], // 12px
        sm: ["0.875rem", { lineHeight: "1.25rem" }], // 14px
        base: ["1rem", { lineHeight: "1.5rem" }], // 16px
        lg: ["1.125rem", { lineHeight: "1.75rem" }], // 18px
        xl: ["1.25rem", { lineHeight: "1.75rem" }], // 20px
        "2xl": ["1.5rem", { lineHeight: "2rem" }], // 24px
        "3xl": ["1.875rem", { lineHeight: "2.25rem" }], // 30px
        "4xl": ["2.25rem", { lineHeight: "2.5rem" }], // 36px
        "5xl": ["3rem", { lineHeight: "1" }], // 48px
        "6xl": ["3.75rem", { lineHeight: "1" }], // 60px
      },
      // Spacing scale – consistent margins/padding
      spacing: {
        0: "0px",
        1: "0.25rem", // 4px
        2: "0.5rem", // 8px
        3: "0.75rem", // 12px
        4: "1rem", // 16px
        5: "1.25rem", // 20px
        6: "1.5rem", // 24px
        8: "2rem", // 32px
        10: "2.5rem", // 40px
        12: "3rem", // 48px
        16: "4rem", // 64px
        20: "5rem", // 80px
        24: "6rem", // 96px
        32: "8rem", // 128px
      },
      backgroundImage: {
        "tech-gradient": "radial-gradient(ellipse at top, #1e3a8a 0%, #091428 50%, #030712 100%)",
        "metallic-button": "linear-gradient(180deg, #f8fafc 0%, #cbd5e1 50%, #94a3b8 100%)",
      },
    },
  },
  plugins: [],
};

export default config;
