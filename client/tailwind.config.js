/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        darkBg: '#09090b', // Deep zinc 950
        darkCard: 'rgba(17, 17, 17, 0.75)', // Glass container
        glowIndigo: '#6366f1',
        glowEmerald: '#10b981',
        glowViolet: '#8b5cf6',
      },
      boxShadow: {
        'glass-glow': '0 8px 32px 0 rgba(99, 102, 241, 0.15)',
        'emerald-glow': '0 8px 32px 0 rgba(16, 185, 129, 0.15)',
        'violet-glow': '0 8px 32px 0 rgba(139, 92, 246, 0.15)',
      },
      backdropBlur: {
        xs: '2px',
      }
    },
  },
  plugins: [],
}
