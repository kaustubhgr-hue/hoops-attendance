import { useId } from 'react'

const BODY = 'M20 4 C21 13 26 17 32 17 C38 17 43 13 44 4 L52 5.5 C52 16 54 23 60 27 L59 66 Q59 69 56 69.3 Q32 72 8 69.3 Q5 69 5 66 L4 27 C10 23 12 16 12 5.5 Z'
const TRIM = 'M20 4 C21 13 26 17 32 17 C38 17 43 13 44 4 M12 5.5 C12 16 10 23 4 27 M52 5.5 C52 16 54 23 60 27'
const TOP = 4, BOTTOM = 70.5, VB = 72

// Where a percentage sits on the jersey, as a fraction of its height from the top.
export const levelAt = (pct) => (BOTTOM - (Math.max(0, Math.min(100, pct)) / 100) * (BOTTOM - TOP)) / VB

const STATUS = {
  present: ['var(--color-jersey)', 'var(--color-on-jersey)'],
  late: ['var(--color-st-late)', 'var(--color-on-accent)'],
  absent: ['var(--color-st-absent)', 'var(--color-on-accent)'],
}

const initials = (name) => name.split(/\s+/).map((x) => x[0]).join('').slice(0, 2).toUpperCase()

// The team's jersey, used three ways:
//   pct     fills with blue up to that attendance percentage
//   status  one solid colour (excused is a dashed outline)
//   neither plain cloth, as a player's tag in lists
export default function Jersey({ player, pct, status, className = '' }) {
  const id = useId().replace(/[^\w-]/g, '')
  const label = String(player.jersey_number ?? initials(player.name))
  const num = (fill) => (
    <text x="32" y="51.5" textAnchor="middle" fill={fill} fontFamily="var(--font-display)" fontWeight="800" fontSize={label.length > 1 ? 29 : 32}>{label}</text>
  )
  const base = (fill, trim, number) => (
    <>
      <path d={BODY} fill={fill} />
      <path d={TRIM} fill="none" stroke={trim} strokeWidth="2" strokeLinecap="round" />
      {num(number)}
    </>
  )
  return (
    <svg viewBox="0 0 64 72" aria-hidden className={`block ${className}`}>
      {status === 'excused' ? (
        <>
          <path d={BODY} fill="none" stroke="var(--color-st-excused)" strokeWidth="1.75" strokeDasharray="4.5 4" />
          {num('var(--color-st-excused)')}
        </>
      ) : status ? (
        <g className="transition-[fill]">{base(STATUS[status][0], status === 'present' ? 'rgba(255,255,255,.55)' : 'rgba(0,0,0,.3)', STATUS[status][1])}</g>
      ) : (
        <>
          {base('var(--color-cloth)', 'rgba(255,255,255,.14)', 'var(--color-on-jersey)')}
          {pct != null && (
            <>
              <clipPath id={id}><rect className="jersey-fill" x="0" y={levelAt(pct) * VB} width="64" height={VB} /></clipPath>
              <g clipPath={`url(#${id})`}>{base('var(--color-jersey)', 'rgba(255,255,255,.55)', 'var(--color-on-jersey)')}</g>
            </>
          )}
        </>
      )}
    </svg>
  )
}
