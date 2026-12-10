import { useMemo, useState } from 'react'
import Icon from './Icon'
import { Figures, SectionHead, StatusKey, StatusTick } from './ui'
import { STATUS_LABEL } from '../lib/stats'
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
  // Players who missed most this week first, then lowest season %.
  const rows = [...r.rows].sort((a, b) => (a.counted ? a.came / a.counted : 1) - (b.counted ? b.came / b.counted : 1) || (a.overallPct ?? 0) - (b.overallPct ?? 0))

  async function download() {
    setBusy(true)
    try { const { weeklyPdf } = await import('../lib/exportPdf'); await weeklyPdf(data, from) }
    finally { setBusy(false) }
  }

  return (
    <section className="min-w-0">
      <SectionHead title="Weekly report" sub={`${fmtRange(r.from, r.to)}${from === thisWeek ? ', this week' : ''}`}
        aside={
          <div className="flex flex-wrap items-center gap-1.5">
            <button className="btn-ghost btn-sm w-10 px-0" aria-label="Previous week" onClick={() => setFrom(addDays(from, -7))}><Icon name="left" /></button>
            <button className="btn-ghost btn-sm w-10 px-0" aria-label="Next week" disabled={from >= thisWeek} onClick={() => setFrom(addDays(from, 7))}><Icon name="right" /></button>
            <button className="btn-primary btn-sm" onClick={download} disabled={busy}><Icon name="down" />{busy ? 'Making PDF' : 'Download PDF'}</button>
          </div>
        } />

      <Figures items={[
        [r.week.length, 'Sessions'],
        [r.avg === null ? '–' : `${r.avg}%`, 'Turnout'],
        [r.perfect.length, 'Made every session'],
        [r.missed.length, `Under ${t}% this week`, r.missed.length > 0],
      ]} className="mb-1" />

      {!r.week.length ? (
        <p className="py-6 text-center text-muted">No sessions marked this week.</p>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-[15px]">
              <thead>
                <tr className="border-b border-line text-left text-[13px] font-semibold text-muted">
                  <th className="py-2.5 pr-2 font-semibold">Player</th>
                  {r.week.map((s) => (
                    <th key={s.id} className={`px-1.5 py-2.5 text-center font-semibold ${s.type === 'match' ? 'text-leather' : ''}`}>
                      {day(s.date)}{s.type === 'match' ? ' (M)' : ''}
                    </th>
                  ))}
                  <th className="px-1.5 py-2.5 text-right font-semibold">Week</th>
                  <th className="py-2.5 pl-1.5 text-right font-semibold">Season</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((x) => (
                  <tr key={x.player.id} className="border-b border-line">
                    <td className="whitespace-nowrap py-2.5 pr-2 font-semibold">{x.player.name}</td>
                    {x.statuses.map((st, i) => (
                      <td key={i} className="px-1.5 py-2.5">
                        <span className="flex justify-center">{st ? <StatusTick status={st} title={STATUS_LABEL[st]} /> : <span className="text-muted">–</span>}</span>
                      </td>
                    ))}
                    <td className={`tnum px-1.5 py-2.5 text-right ${x.counted && x.came < x.counted ? 'text-st-absent' : ''}`}>{x.counted ? `${x.came}/${x.counted}` : '–'}</td>
                    <td className={`display tnum py-2.5 pl-1.5 text-right text-[22px] ${x.overallPct !== null && x.overallPct < t ? 'text-st-absent' : ''}`}>{x.overallPct ?? '–'}{x.overallPct === null ? '' : '%'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-3"><StatusKey extra={<span>(M) is a match</span>} /></div>
        </>
      )}
    </section>
  )
}
