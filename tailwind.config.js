/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        aditya: {
          gold: "#C59A45",
          "gold-bright": "#D4AF37",
          "gold-light": "#F3E5AB",
          "gold-muted": "#997328",
          "gold-dark": "#7A5A1B",
          blue: {
            DEFAULT: "#004B87",
            dark: "#003B73",
            deep: "#0F3663",
            navy: "#0A2540",
            light: "#EBF3FA",
          },
          navy: {
            950: "#101114",
            900: "#16171b",
            850: "#1c1d22",
            800: "#22242b",
            750: "#282a32",
            700: "#32353e",
            600: "#444754",
            500: "#5c6170",
          }
        }
      },
      boxShadow: {
        'gold-sm': '0 0 12px rgba(212, 175, 55, 0.15)',
        'gold-md': '0 0 24px rgba(212, 175, 55, 0.25)',
        'gold-lg': '0 0 36px rgba(212, 175, 55, 0.35)',
        'blue-sm': '0 0 12px rgba(0, 75, 135, 0.20)',
        'card-glow': '0 8px 32px 0 rgba(0, 0, 0, 0.37)',
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'spin-slow': 'spin 12s linear infinite',
      }
    },
  },
  plugins: [],
};
