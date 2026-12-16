      },
      boxShadow: {
        DEFAULT: 'var(--shadow)',
        card: 'var(--shadow)',
        inset: 'inset 0 0 0 3px var(--ruta), 0 0 0 2px white'
      },
      borderRadius: {
        DEFAULT: '12px',
        card: '18px',
        pill: '9999px',
        btn: '12px'
      },
      spacing: { '18': '4.5rem', '22': '5.5rem', '30': '7.5rem' },
      minHeight: { '44': '44px', '52': '52px' },
      maxWidth: { '760': '760px', '1320': '1320px' },
      aspectRatio: { '16/10': '16/10', '9/12': '9/12' },
      transitionDuration: { '120': '120ms', '300': '300ms' },
      keyframes: {
        drive: { 'to': { backgroundPosition: '60px center' } },
        shim: { 'to': { backgroundPosition: '-300% 0' } },
        pop: { 'from': { opacity: '0', transform: 'translateY(10px) scale(0.94)' }, 'to': { opacity: '1', transform: 'none' } },
        rise: { 'from': { opacity: '0', transform: 'translateY(14px)' }, 'to': { opacity: '1', transform: 'none' } },
        breathe: { '50%': { transform: 'translateY(-2px)' } },
        spin: { 'to': { transform: 'rotate(360deg)' } }
      },
      animation: {
        drive: 'drive 1.6s linear infinite',
        shim: 'shim 1.2s linear infinite',
        pop: 'pop 0.45s cubic-bezier(0.2,0.9,0.3,1.2)',
        rise: 'rise 0.35s ease-out',
        breathe: 'breathe 1.6s ease-in-out infinite',
        spin: 'spin 0.8s linear infinite'
      }
    }
  },
  plugins: [],
} satisfies Config
