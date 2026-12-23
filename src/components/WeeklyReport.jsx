import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from './Icon'
import { DayRing, SectionHead, StatusKey, StatusTick, TypeKey } from './ui'
import { STATUS_LABEL, turnoutBySession } from '../lib/stats'
import { weekReport } from '../lib/reports'
import { addDays, fmtRange, localToday, parse, weekStart } from '../lib/dates'

const weekday = (d, style = 'short') => parse(d).toLocaleDateString(undefined, { weekday: style })

// One week at a time: a ring per day, a one-line summary, then who made what.
export default function WeeklyReport({ data, linkTo }) {
  const today = localToday()
  const thisWeek = weekStart(today)
  // Open on the latest week that has a session, so the section is never empty on a quiet Monday.
  const [from, setFrom] = useState(() => {
    const latest = data.sessions[0]?.date
    return latest && weekStart(latest) < thisWeek && !data.sessions.some((s) => s.date >= thisWeek) ? weekStart(latest) : thisWeek
  })
  const [busy, setBusy] = useState(false)
  const r = useMemo(() => weekReport(data, from), [data, from])
  const byDate = useMemo(() => {
    const m = new Map()
    for (const t of turnoutBySession(r.week, data.attendance)) m.set(t.session.date, [...(m.get(t.session.date) ?? []), { type: t.session.type, pct: t.pct, attended: t.attended, total: t.total }])
    return m
  }, [r, data.attendance])
  const t = data.threshold
  // Players who missed most this week first, then lowest season %.
  const rows = [...r.rows].sort((a, b) => (a.counted ? a.came / a.counted : 1) - (b.counted ? b.came / b.counted : 1) || (a.overallPct ?? 0) - (b.overallPct ?? 0))

  async function download() {
    setBusy(true)
    try { const { weeklyPdf } = await import('../lib/exportPdf'); await weeklyPdf(data, from) }
    finally { setBusy(false) }
  }

  return (
    <section className="min-w-0">
      <SectionHead title={from === thisWeek ? 'This week' : 'Weekly report'} sub={fmtRange(r.from, r.to)}
        aside={
          <div className="-mr-2 flex items-center lg:mr-0">
            <button className="btn-icon" aria-label="Previous week" onClick={() => setFrom(addDays(from, -7))}><Icon name="left" /></button>
            <button className="btn-icon" aria-label="Next week" disabled={from >= thisWeek} onClick={() => setFrom(addDays(from, 7))}><Icon name="right" /></button>
          </div>
        } />

      <div className="card">
        <div className="grid grid-cols-7">
          {Array.from({ length: 7 }, (_, i) => addDays(from, i)).map((d) => {
            const list = byDate.get(d)
            const body = <>
              <span className="text-xs font-medium text-muted">{weekday(d)}</span>
              <DayRing day={parse(d).getDate()} sessions={list} today={d === today} />
            </>
            return list ? (
              <Link key={d} to={linkTo(d)} className="grid justify-items-center gap-1.5 rounded-xl"
                aria-label={`${weekday(d, 'long')}, ${list.map((x) => `${x.type}, ${x.attended} of ${x.total} came`).join('; ')}`}>{body}</Link>
            ) : <div key={d} className="grid justify-items-center gap-1.5">{body}</div>
          })}
        </div>

        {!r.week.length ? (
          <p className="pb-1 pt-6 text-center text-muted">No sessions marked this week.</p>
        ) : (
          <>
            <div className="mt-4"><TypeKey><span>The ring is turnout. Tap a day for names.</span></TypeKey></div>
            <p className="mt-6 text-lg font-medium leading-snug">
              {r.week.length} session{r.week.length === 1 ? '' : 's'}, {r.avg === null ? 'no turnout yet' : `${r.avg}% turnout`}.{' '}
              <span className="text-muted">{r.perfect.length} made every session{r.missed.length ? `, ${r.missed.length} came in under ${t}%` : ''}.</span>
            </p>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full border-collapse text-[15px]">
                <thead>
                  <tr className="text-left text-[13px] text-muted">
                    <th className="py-2 pr-2 font-medium">Player</th>
                    {r.week.map((s) => (
                      <th key={s.id} className="px-1.5 py-2 text-center font-medium" title={s.type}>
                        <span className="inline-flex items-center gap-1">{weekday(s.date)}{s.type === 'match' && <i className="h-1.5 w-1.5 rounded-full bg-leather" />}</span>
                      </th>
                    ))}
                    <th className="px-1.5 py-2 text-right font-medium">Week</th>
                    <th className="py-2 pl-1.5 text-right font-medium">Season</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((x) => (
                    <tr key={x.player.id} className="border-t border-line">
                      <td className="max-w-[38vw] truncate py-2.5 pr-2 font-medium sm:max-w-none">{x.player.name}</td>
                      {x.statuses.map((st, i) => (
                        <td key={i} className="px-1.5 py-2.5">
                          <span className="flex justify-center">{st ? <StatusTick status={st} title={STATUS_LABEL[st]} /> : <span className="text-muted">–</span>}</span>
                        </td>
                      ))}
                      <td className="tnum px-1.5 py-2.5 text-right text-muted">{x.counted ? `${x.came}/${x.counted}` : '–'}</td>
                      <td className={`tnum py-2.5 pl-1.5 text-right font-semibold ${x.overallPct !== null && x.overallPct < t ? 'text-st-absent' : ''}`}>{x.overallPct ?? '–'}{x.overallPct === null ? '' : '%'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
              <StatusKey />
              <button className="btn-ghost btn-sm w-full sm:w-auto" onClick={download} disabled={busy}><Icon name="down" className="h-[18px] w-[18px]" />{busy ? 'Making PDF' : 'Weekly PDF'}</button>
            </div>
          </>
        )}
      </div>
    </section>
  )
}
