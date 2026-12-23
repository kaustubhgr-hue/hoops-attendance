import { useEffect, useRef, useState } from 'react'
import Icon from './Icon'
import { STATUS_LABEL, STATUS_VAR, chrono, shortDate } from '../lib/stats'

// One mark per session. Height is how much they were there: present full, late shorter, absent a dot, excused a hollow dot.
export function StatusTick({ status, title, className = 'h-5 items-end' }) {
  const color = STATUS_VAR[status]
  const style = {
    present: { height: '100%', background: color },
    late: { height: '58%', background: color },
    absent: { height: 7, background: color },
    excused: { height: 7, border: `1.5px solid ${color}` },
  }[status]
  return (
    <span title={title} className={`flex w-[7px] shrink-0 ${className}`}>
      <span className="block w-full rounded-full" style={style} />
    </span>
  )
}

export function SeasonStrip({ playerId, sessions, attendance, limit = 24 }) {
  const mine = new Map(attendance.filter((a) => a.player_id === playerId).map((a) => [a.session_id, a.status]))
  const marked = chrono(sessions).filter((s) => mine.has(s.id)).slice(-limit)
  if (!marked.length) return null
  return (
    <div className="flex items-end gap-[5px]" role="img"
      aria-label={`Last ${marked.length} sessions: ${marked.map((s) => STATUS_LABEL[mine.get(s.id)]).join(', ')}`}>
      {marked.map((s) => (
        <StatusTick key={s.id} status={mine.get(s.id)} title={`${shortDate(s.date)}, ${s.type}: ${STATUS_LABEL[mine.get(s.id)]}`} />
      ))}
    </div>
  )
}

export function StatusKey() {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-[13px] text-muted">
      {Object.keys(STATUS_LABEL).map((s) => (
        <span key={s} className="flex items-center gap-1.5"><StatusTick status={s} className="h-3.5 items-center" />{STATUS_LABEL[s]}</span>
      ))}
    </div>
  )
}

// Key for practice and match marks.
export function TypeKey({ children }) {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-[13px] text-muted">
      <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-jersey" />Practice</span>
      <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-leather" />Match</span>
      {children}
    </div>
  )
}

export function Segmented({ options, value, onChange, className = '', label }) {
  return (
    <div className={`inline-grid auto-cols-fr grid-flow-col rounded-xl bg-raised p-1 ${className}`} role="radiogroup" aria-label={label}>
      {options.map(([v, text]) => (
        <button key={v} type="button" role="radio" aria-checked={value === v} onClick={() => onChange(v)}
          className={`min-h-10 rounded-[9px] px-3.5 text-sm font-semibold transition-colors ${value === v ? 'bg-chalk text-court' : 'text-muted hover:text-chalk'}`}>
          {text}
        </button>
      ))}
    </div>
  )
}

export function PageTitle({ children, sub, aside }) {
  return (
    <div className="mb-7">
      <div className="flex min-h-12 items-center justify-between gap-4">
        <h1 className="text-[32px] font-semibold leading-[1.1] tracking-[-0.025em]">{children}</h1>
        {aside}
      </div>
      {sub && <p className="mt-1 text-muted">{sub}</p>}
    </div>
  )
}

export function SectionHead({ title, sub, aside }) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 className="text-xl font-semibold tracking-[-0.015em]">{title}</h2>
        {sub && <p className="mt-0.5 text-[15px] text-muted">{sub}</p>}
      </div>
      {aside}
    </div>
  )
}

export function Badge({ badge }) {
  return (
    <span title={badge.detail} className="inline-flex items-center gap-2 rounded-full bg-raised py-2 pl-2.5 pr-3.5 text-sm font-semibold">
      <span className="text-leather"><Icon name={badge.icon} className="h-[18px] w-[18px]" /></span>{badge.title}
    </span>
  )
}

// A date with a ring around it per session: how far the ring goes round is the turnout.
export function DayRing({ day, sessions = [], today = false, selected = false }) {
  return (
    <span className={`relative grid h-11 w-11 place-items-center rounded-full ${selected ? 'bg-raised' : ''}`}>
      <svg viewBox="0 0 44 44" aria-hidden className="absolute inset-0 -rotate-90">
        {sessions.slice(0, 2).map((s, i) => {
          const r = 20 - i * 4.5, len = 2 * Math.PI * r
          return (
            <g key={i} fill="none" strokeWidth="3">
              <circle cx="22" cy="22" r={r} stroke="var(--color-line)" />
              {!!s.pct && <circle cx="22" cy="22" r={r} strokeLinecap="round" stroke={s.type === 'match' ? 'var(--color-leather)' : 'var(--color-jersey)'}
                strokeDasharray={`${(len * s.pct) / 100} ${len}`} />}
            </g>
          )
        })}
      </svg>
      <span className={`tnum relative text-[15px] font-semibold ${sessions.length || today || selected ? 'text-chalk' : 'text-muted'}`}>{day}</span>
      {today && <span className="absolute bottom-[7px] h-1 w-1 rounded-full bg-chalk" />}
    </span>
  )
}

// Bottom sheet on phones (drag the handle down to close), floating side panel on laptops.
export function Sheet({ label, onClose, children }) {
  const [drag, setDrag] = useState(0)
  const [before] = useState(() => document.activeElement) // read before autoFocus moves it
  const start = useRef(null)
  const panel = useRef(null)
  const close = useRef(onClose)
  useEffect(() => { close.current = onClose })
  useEffect(() => {
    const key = (e) => {
      if (e.key === 'Escape') close.current()
      if (e.key !== 'Tab') return
      const f = [...panel.current.querySelectorAll('button, a[href], input')].filter((x) => !x.disabled)
      if (e.shiftKey ? document.activeElement === f[0] : document.activeElement === f.at(-1)) {
        e.preventDefault(); (e.shiftKey ? f.at(-1) : f[0]).focus()
      }
    }
    if (!panel.current.contains(document.activeElement)) panel.current.querySelector('button').focus()
    document.addEventListener('keydown', key)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', key); document.body.style.overflow = prev; before?.focus?.({ preventScroll: true }) }
  }, [before])
  const end = () => { if (drag > 110) onClose(); start.current = null; setDrag(0) }
  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/65 motion-safe:animate-[fade-in_.2s_both]" onClick={onClose} />
      <div ref={panel} role="dialog" aria-modal="true" aria-label={label}
        style={drag ? { transform: `translateY(${drag}px)`, transition: 'none' } : undefined}
        className="fixed inset-x-0 bottom-0 z-[41] flex max-h-[92dvh] flex-col rounded-t-[26px] bg-panel transition-transform motion-safe:animate-[sheet-up_.32s_cubic-bezier(.2,.8,.2,1)_backwards] md:inset-y-3 md:left-auto md:right-3 md:max-h-none md:w-[520px] md:rounded-[26px] md:motion-safe:animate-[sheet-side_.28s_cubic-bezier(.2,.8,.2,1)_backwards]">
        <div className="relative flex h-14 shrink-0 touch-none items-center justify-end pr-2.5"
          onPointerDown={(e) => { if (e.pointerType === 'touch' && !e.target.closest('button')) { start.current = e.clientY; e.currentTarget.setPointerCapture(e.pointerId) } }}
          onPointerMove={(e) => { if (start.current !== null) setDrag(Math.max(0, e.clientY - start.current)) }}
          onPointerUp={end} onPointerCancel={end}>
          <span className="absolute left-1/2 top-2.5 h-[5px] w-10 -translate-x-1/2 rounded-full bg-line md:hidden" />
          <button autoFocus className="btn-icon" onClick={onClose} aria-label="Close"><Icon name="x" /></button>
        </div>
        <div className="overflow-y-auto overscroll-contain px-5 pb-[calc(2rem+env(safe-area-inset-bottom))] md:px-8">{children}</div>
      </div>
    </>
  )
}
