import { useMemo, useState } from 'react'
import Icon from './Icon'
import { StatusTick } from './ui'
import { weekReport } from '../lib/reports'
import { addDays, fmtRange, localToday, weekStart } from '../lib/dates'

const day = (d) => new Date(d + 'T00:00:00').toLocaleDateString(undefined, { weekday: 'short' })

export default function WeeklyReport({ data }) {
  const thisWeek = weekStart(localToday())
  // Open on the latest week that has a session, so the section is never empty on a quiet Monday.
  const [from, setFrom] = useState(() => {
    const latest = data.sessions[0]?.date
    return latest && weekStart(latest) < thisWeek && !data.sessions.some((s) => s.date >= thisWeek) ? weekStart(latest) : thisWeek
  })
  const [busy, setBusy] = useState(false)
  const r = useMemo(() => weekReport(data, from), [data, from])
  const t = data.threshold

  async function download() {
    setBusy(true)
    try { const { weeklyPdf } = await import('../lib/exportPdf'); await weeklyPdf(data, from) }
    finally { setBusy(false) }
  }

  return (
    <section className="card min-w-0">
      <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-2">
        <div className="mr-auto">
          <h2 className="text-lg font-semibold">Weekly report</h2>
          <p className="text-sm text-muted">{fmtRange(r.from, r.to)}{from === thisWeek ? ', this week' : ''}</p>
        </div>
        <div className="flex items-center gap-1">
          <button className="btn-ghost min-h-9 px-2" aria-label="Previous week" onClick={() => setFrom(addDays(from, -7))}><Icon name="chevron" className="h-4 w-4 rotate-90" /></button>
          <button className="btn-ghost min-h-9 px-2" aria-label="Next week" disabled={from >= thisWeek} onClick={() => setFrom(addDays(from, 7))}><Icon name="chevron" className="h-4 w-4 -rotate-90" /></button>
        </div>
        <button className="btn-primary min-h-9" onClick={download} disabled={busy}>{busy ? 'Making PDF' : 'Download PDF'}</button>
      </div>

      <div className="grid grid-cols-2 gap-4 border-y border-line py-4 sm:grid-cols-4">
        <Fig value={r.week.length} label="Sessions" />
        <Fig value={r.avg === null ? '–' : `${r.avg}%`} label="Turnout" />
        <Fig value={r.perfect.length} label="Made every session" />
        <Fig value={r.missed.length} label={`Under ${t}% this week`} warn={r.missed.length > 0} />
      </div>

      {!r.week.length ? (
        <p className="py-6 text-center text-muted">No sessions marked this week.</p>
      ) : (
        <div className="mt-4 grid gap-6 md:grid-cols-2">
          <div className="min-w-0">
            <h3 className="mb-2 text-sm font-semibold text-muted">Sessions</h3>
            <ul className="space-y-2">
              {r.bySession.map((s) => (
                <li key={s.session.id} className="flex items-center gap-3">
                  <span className="w-10 text-sm text-muted">{day(s.session.date)}</span>
                  <span className={`w-16 text-sm capitalize ${s.session.type === 'match' ? 'font-semibold text-leather' : ''}`}>{s.session.type}</span>
                  <span className="relative h-2 flex-1 overflow-hidden rounded-full bg-line">
                    <span className="absolute inset-y-0 left-0 rounded-full bg-chalk" style={{ width: `${s.pct ?? 0}%` }} />
                  </span>
                  <span className="tnum w-20 text-right text-sm">{s.came} of {s.counted}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="min-w-0">
            <h3 className="mb-2 text-sm font-semibold text-muted">Missed sessions this week</h3>
            <ul className="space-y-2">
              {r.missed.map((x) => (
                <li key={x.player.id} className="flex items-center gap-3">
                  <span className="flex-1 truncate">{x.player.name}</span>
                  <span className="flex gap-[3px]">{x.statuses.map((st, i) => st ? <StatusTick key={i} status={st} /> : <span key={i} className="w-[7px]" />)}</span>
                  <span className="tnum w-12 text-right text-sm font-semibold text-st-absent">{x.came}/{x.counted}</span>
                </li>
              ))}
              {!r.missed.length && <li className="text-muted">Nobody fell under the target this week.</li>}
            </ul>
          </div>
        </div>
      )}
    </section>
  )
}

function Fig({ value, label, warn }) {
  return (
    <div>
      <div className={`display tnum text-3xl ${warn ? 'text-st-absent' : 'text-chalk'}`}>{value}</div>
      <div className="text-sm text-muted">{label}</div>
    </div>
  )
}
