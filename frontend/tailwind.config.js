export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#f4f1ea',
        ink: '#111827',
        mist: '#ebe5db',
        line: '#d8d1c3',
        panel: '#fffdf8',
        accent: '#d97706',
        accentSoft: '#f4c98a',
        signal: '#14532d',
        danger: '#991b1b',
      },
      fontFamily: {
        sans: ['Manrope', 'system-ui', 'sans-serif'],
        mono: ['IBM Plex Mono', 'monospace'],
      },
      boxShadow: {
        panel: '0 20px 60px rgba(17, 24, 39, 0.08)',
      },
      backgroundImage: {
        'grid-fade': 'linear-gradient(rgba(17,24,39,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(17,24,39,0.06) 1px, transparent 1px)',
        'hero-glow': 'radial-gradient(circle at top left, rgba(217,119,6,0.18), transparent 38%), radial-gradient(circle at top right, rgba(20,83,45,0.12), transparent 32%)',
      },
      backgroundSize: {
        grid: '32px 32px',
      },
    },
  },
  plugins: [],
}
