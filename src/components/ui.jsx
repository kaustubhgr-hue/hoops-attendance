import { useEffect } from 'react'
import Icon from './Icon'
import { STATUS_LABEL, STATUS_VAR, chrono, shortDate } from '../lib/stats'

export const JERSEY_PATH = 'M16 4 L24 4 Q32 15 40 4 L48 4 Q50 18 58 22 L58 66 Q58 70 54 70 L10 70 Q6 70 6 66 L6 22 Q14 18 16 4 Z'

// A small jersey with the player's number (or initials when there's no number).
export function JerseyTile({ number, name, size = 'md' }) {
  const w = size === 'lg' ? 52 : size === 'sm' ? 34 : 40
  const initials = name.split(/\s+/).map((x) => x[0]).join('').slice(0, 2).toUpperCase()
  const label = number ?? initials
  return (
    <span aria-hidden className="grid shrink-0 place-items-center" style={{ width: w, height: w * 1.1 }}>
      <svg viewBox="0 0 64 72" className="h-full w-full">
        <path d={JERSEY_PATH} fill="var(--color-raised)" stroke="var(--color-line)" strokeWidth="1.5" />
        <text x="32" y="52" textAnchor="middle" fill="var(--color-chalk)" fontFamily="var(--font-display)" fontWeight="800"
          fontSize={String(label).length > 1 ? 26 : 30}>{label}</text>
      </svg>
    </span>
  )
}

// One tick per session. Shape backs up colour: present full, late short, absent full, excused hollow.
export function StatusTick({ status, title }) {
  const color = STATUS_VAR[status]
  const style = status === 'excused'
    ? { height: '100%', border: `1.5px solid ${color}` }
    : { height: status === 'late' ? '55%' : '100%', background: color }
  return (
    <span title={title} className="flex h-5 w-1.5 shrink-0 items-end">
      <span className="block w-full rounded-[2px]" style={style} />
    </span>
  )
}

export function SeasonStrip({ playerId, sessions, attendance, limit = 16 }) {
  const mine = new Map(attendance.filter((a) => a.player_id === playerId).map((a) => [a.session_id, a.status]))
  const marked = chrono(sessions).filter((s) => mine.has(s.id)).slice(-limit)
  if (!marked.length) return <span className="text-sm text-muted">No sessions yet</span>
  return (
    <div className="flex items-end gap-[3px]" role="img"
      aria-label={`Last ${marked.length} sessions: ${marked.map((s) => STATUS_LABEL[mine.get(s.id)]).join(', ')}`}>
      {marked.map((s) => (
        <StatusTick key={s.id} status={mine.get(s.id)} title={`${shortDate(s.date)}, ${s.type}: ${STATUS_LABEL[mine.get(s.id)]}`} />
      ))}
    </div>
  )
}

export function StatusKey({ extra }) {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted">
      {Object.keys(STATUS_LABEL).map((s) => (
        <span key={s} className="flex items-end gap-1.5"><span className="flex h-3.5"><StatusTick status={s} /></span>{STATUS_LABEL[s]}</span>
      ))}
      {extra}
    </div>
  )
}

export function Pct({ value, threshold, className = '' }) {
  const low = value !== null && value < threshold
  return (
    <span className={`display tnum ${low ? 'text-st-absent' : 'text-chalk'} ${className}`}>
      {value === null ? '–' : value}<span className="text-[0.45em] text-muted">{value === null ? '' : '%'}</span>
    </span>
  )
}

export function Segmented({ options, value, onChange, className = '', label }) {
  return (
    <div className={`inline-grid grid-flow-col gap-0.5 rounded-[10px] bg-raised p-[3px] ${className}`} role="radiogroup" aria-label={label}>
      {options.map(([v, text]) => (
        <button key={v} type="button" role="radio" aria-checked={value === v} onClick={() => onChange(v)}
          className={`min-h-9 rounded-lg px-3.5 text-sm font-semibold ${value === v ? 'bg-chalk text-court' : 'text-muted hover:text-chalk'}`}>
          {text}
        </button>
      ))}
    </div>
  )
}

export function PageTitle({ children, sub, aside }) {
  return (
    <div className="mb-[22px] flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
      <div>
        <h1 className="display text-[46px]">{children}</h1>
        {sub && <p className="mt-1.5 text-muted">{sub}</p>}
      </div>
      {aside}
    </div>
  )
}

export function SectionHead({ title, sub, aside }) {
  return (
    <div className="mb-3.5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className="text-lg font-semibold">{title}</h2>
        {sub && <p className="mt-0.5 text-sm text-muted">{sub}</p>}
      </div>
      {aside}
    </div>
  )
}

export function Badge({ badge }) {
  return (
    <span title={badge.detail}
      className="inline-flex items-center gap-2 rounded-full border border-leather/50 py-1.5 pl-2 pr-3 text-sm font-semibold text-chalk">
      <span className="text-leather"><Icon name={badge.icon} className="h-[18px] w-[18px]" /></span>{badge.title}
    </span>
  )
}

// Three figures in a ruled row.
export function Figures({ items, className = '' }) {
  return (
    <div className={`grid border-y border-line ${className}`} style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
      {items.map(([value, label, warn], i) => (
        <div key={label} className={`min-w-0 pb-3 pt-3.5 ${i ? `border-l border-line ${items.length > 3 ? 'pl-2.5 sm:pl-4' : 'pl-4'}` : ''}`}>
          <div className={`display tnum ${items.length > 3 ? 'text-[32px] sm:text-[44px]' : 'text-[44px]'} ${warn ? 'text-st-absent' : ''}`}>{value}</div>
          <span className={`mt-1 block text-muted ${items.length > 3 ? 'text-[13px] sm:text-sm' : 'text-sm'}`}>{label}</span>
        </div>
      ))}
    </div>
  )
}

// The team average drawn as the three-point line: the arc fills to the percentage, the tick is the target.
export function Gauge({ value, target, caption }) {
  const R = 170, cx = 200, cy = 222, len = Math.PI * R
  const at = (f, r) => { const a = Math.PI - Math.PI * f; return [cx + r * Math.cos(a), cy - r * Math.sin(a)] }
  const t = Math.max(0, Math.min(100, target)) / 100
  const [t1x, t1y] = at(t, R - 15), [t2x, t2y] = at(t, R + 15), [lx, ly] = at(t, R + 34)
  const v = value ?? 0
  const arc = `M${cx - R} ${cy} A${R} ${R} 0 0 1 ${cx + R} ${cy}`
  return (
    <div className="mx-auto w-full max-w-[460px]">
      <svg viewBox="0 0 400 236" className="block h-auto w-full overflow-visible" role="img"
        aria-label={`${caption}: ${value ?? 'no data'}${value === null ? '' : ' percent'}. Target ${target} percent.`}>
        <line className="courtline" x1="0" y1={cy} x2="400" y2={cy} />
        <rect className="courtline" x="140" y="92" width="120" height={cy - 92} />
        <path className="courtline" d="M140 92 A60 60 0 0 1 260 92" />
        <path d={arc} fill="none" stroke="var(--color-line)" strokeWidth="14" strokeLinecap="round" />
        {value !== null && (
          <path d={arc} fill="none" stroke="var(--color-leather)" strokeWidth="14" strokeLinecap="round"
            className="motion-safe:animate-[arc-draw_1.1s_cubic-bezier(.2,.7,.2,1)_both_.15s]"
            style={{ strokeDasharray: len, strokeDashoffset: len * (1 - v / 100), '--len': len }} />
        )}
        <line x1={t1x} y1={t1y} x2={t2x} y2={t2y} stroke="var(--color-chalk)" strokeWidth="3" strokeLinecap="round" />
        <text x={lx} y={ly + 4} textAnchor={lx > cx ? 'start' : 'end'} fill="var(--color-muted)" fontSize="14" fontWeight="600">Target {target}%</text>
        <text x={cx} y={cy - 14} textAnchor="middle" fill="var(--color-chalk)" fontFamily="var(--font-display)" fontWeight="800" fontSize="118"
          className="tnum" style={{ paintOrder: 'stroke' }} stroke="var(--color-court)" strokeWidth="14" strokeLinejoin="round">
          {value ?? '–'}{value !== null && <tspan fontSize="52" fill="var(--color-muted)">%</tspan>}
        </text>
      </svg>
      <div className="mt-1.5 text-center text-muted">{caption}</div>
    </div>
  )
}

// Bottom sheet on phones, side panel on laptops.
export function Sheet({ label, onClose, actions, children }) {
  useEffect(() => {
    const key = (e) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', key)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', key); document.body.style.overflow = prev }
  }, [onClose])
  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/55 motion-safe:animate-[fade-in_.2s_both]" onClick={onClose} />
      <div role="dialog" aria-modal="true" aria-label={label}
        className="fixed inset-x-0 bottom-0 z-[41] max-h-[92vh] overflow-auto rounded-t-[20px] border-t border-line bg-court px-[18px] pb-8 pt-2.5 motion-safe:animate-[sheet-up_.28s_cubic-bezier(.2,.8,.2,1)_both] md:inset-y-0 md:left-auto md:right-0 md:max-h-none md:w-[560px] md:rounded-none md:border-l md:border-t-0 md:px-7 md:pt-[22px] md:motion-safe:animate-[sheet-side_.28s_cubic-bezier(.2,.8,.2,1)_both]">
        <div className="mx-auto mb-2 h-[5px] w-11 rounded-full bg-line md:hidden" />
        <div className="mb-3 flex justify-end gap-2">
          {actions}
          <button autoFocus className="btn-ghost btn-sm w-10 px-0" onClick={onClose} aria-label="Close"><Icon name="x" /></button>
        </div>
        {children}
      </div>
    </>
  )
}
