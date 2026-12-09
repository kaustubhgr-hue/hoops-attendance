// FIBA half court, top-down, 1 unit = 10 cm. Baseline at top.
export default function Court({ className = '' }) {
  return (
    <svg viewBox="0 0 150 140" className={className} fill="none" aria-hidden>
      <g stroke="var(--color-line)" strokeWidth="0.6">
        <rect x="0.3" y="0.3" width="149.4" height="139.4" />
        <rect x="50.5" y="0.3" width="49" height="58" />
        <circle cx="75" cy="58" r="18" />
        <path d="M9 0.3V29.9A67.5 67.5 0 0 0 141 29.9V0.3" />
        <path d="M57 140a18 18 0 0 1 36 0" />
        <path d="M62.5 15.75a12.5 12.5 0 0 0 25 0" />
      </g>
      <line x1="66" y1="12" x2="84" y2="12" stroke="var(--color-chalk)" strokeWidth="0.8" />
      <circle cx="75" cy="15.75" r="2.3" stroke="var(--color-leather)" strokeWidth="0.9" />
    </svg>
  )
}
