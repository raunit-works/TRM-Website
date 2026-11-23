import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        primary: '#0B3142',
        'primary-dark': '#082A33',
        secondary: '#176978',
        'secondary-hover': '#105261',
        accent: '#648349',
        sage: '#DCE9DF',
        'sage-light': '#EDF3EE',
        background: '#FFFFFF',
        surface: '#FFFFFF',
        text: '#172C34',
        'text-muted': '#586B70',
        border: '#DCE5E1',
        // Talkreach Media process page palette
        navy: '#0B2234',
        green: '#109B3B',
        'deep-green': '#08602F',
        teal: '#078A91',
        mint: '#E6F8EF',
        'mint-bg': '#F8FCFA',
        'body-text': '#52677B',
        'line-border': '#DCECE6',
        // Service page mandated palette (Premium Editorial Consultancy)
        'svc-navy': '#0F172A',
        'svc-green-healthcare': '#10B981',
        'svc-teal-blue': '#0EA5E9',
        'svc-mint-bg': '#F0F5F1',
      },
      opacity: {
        8: '0.08',
        12: '0.12',
        15: '0.15',
        35: '0.35',
        45: '0.45',
        55: '0.55',
        65: '0.65',
        85: '0.85',
      },
      fontFamily: {
        display: ['var(--font-display)', 'sans-serif'],
        sans: ['var(--font-sans)', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 18px 36px rgba(11,49,66,0.08)',
      },
    },
  },
  plugins: [],
};

export default config;
