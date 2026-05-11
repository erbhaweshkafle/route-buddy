/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Brand palette — MUST match the mobile app.
        canvas:        '#F7F7F8',
        card:          '#FFFFFF',
        border:        '#E5E7EB',
        'border-strong': '#D1D5DB',
        text:          '#111111',
        muted:         '#6B7280',
        subtle:        '#9CA3AF',
        accent:        '#FF6B00',
        'accent-soft': '#FFF1E5',
        'accent-press':'#E55F00',
        success:       '#22C55E',
        'success-soft':'#DCFCE7',
        warning:       '#F59E0B',
        'warning-soft':'#FEF3C7',
        error:         '#EF4444',
        'error-soft':  '#FEE2E2',
      },
      fontFamily: {
        sans: [
          '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'Roboto',
          '"Helvetica Neue"', 'Arial', 'sans-serif',
        ],
      },
      boxShadow: {
        card: '0 1px 2px rgba(17, 24, 39, 0.05)',
        cardHover: '0 4px 12px rgba(17, 24, 39, 0.08)',
      },
    },
  },
  plugins: [],
};
