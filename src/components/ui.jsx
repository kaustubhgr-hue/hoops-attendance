import Icon from './Icon'
import { STATUS_LABEL, STATUS_VAR, chrono, shortDate } from '../lib/stats'

export function JerseyTile({ number, name, size = 'md' }) {
  const dims = size === 'lg' ? 'h-16 w-14 text-3xl' : size === 'sm' ? 'h-9 w-8 text-base' : 'h-12 w-11 text-2xl'
  const initials = name.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase()
  return (
    <div aria-hidden className={`display tnum grid shrink-0 place-items-center rounded-t-md rounded-b-[14px] border border-line bg-raised text-chalk ${dims}`}>
      {number ?? <span className="text-[0.6em] text-muted">{initials}</span>}
    </div>
  )
}

// One tick per session. Shape backs up colour: present full, late short, absent full, excused hollow.
export function StatusTick({ status, title }) {
  const color = STATUS_VAR[status]
  const style = status === 'excused'
    ? { height: '100%', border: `1.5px solid ${color}` }
    : { height: status === 'late' ? '55%' : '100%', background: color }
  return (
    <span title={title} className="flex h-5 w-[7px] shrink-0 items-end">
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

export function StatusKey() {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
      {Object.keys(STATUS_LABEL).map((s) => (
        <span key={s} className="flex items-center gap-1.5"><StatusTick status={s} />{STATUS_LABEL[s]}</span>
      ))}
    </div>
  )
}

export function Pct({ value, threshold, className = '' }) {
  const low = value !== null && value < threshold
  return (
    <span className={`display tnum ${low ? 'text-st-absent' : 'text-chalk'} ${className}`}>
      {value === null ? '–' : value}<span className="text-[0.5em] text-muted">{value === null ? '' : '%'}</span>
    </span>
  )
}

export function Segmented({ options, value, onChange, className = '' }) {
  return (
    <div className={`inline-grid grid-flow-col gap-1 rounded-md border border-line bg-court p-1 ${className}`} role="radiogroup">
      {options.map(([v, label]) => (
        <button key={v} type="button" role="radio" aria-checked={value === v} onClick={() => onChange(v)}
          className={`min-h-9 rounded px-3 text-sm font-semibold ${value === v ? 'bg-chalk text-court' : 'text-muted hover:text-chalk'}`}>
          {label}
        </button>
      ))}
    </div>
  )
}

export function PageTitle({ children, aside }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <h1 className="display text-4xl tracking-wide">{children}</h1>
      {aside}
    </div>
  )
}

export function Badge({ badge }) {
  return (
    <span title={badge.detail}
      className="inline-flex items-center gap-1.5 rounded-full border border-leather/60 px-2.5 py-1 text-sm font-medium text-chalk">
      <Icon name={badge.icon} className="h-4 w-4 text-leather" />{badge.title}
    </span>
  )
}
