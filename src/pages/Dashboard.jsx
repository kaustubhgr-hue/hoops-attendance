import PageSkeleton from '../components/Skeleton'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useTeamData } from '../lib/useTeamData'
import { chrono, playerStats, turnoutBySession } from '../lib/stats'
import { playerStreaks } from '../lib/streaks'
import { addDays, localToday, parse, weekStart } from '../lib/dates'
import { TurnoutChart } from '../components/Charts'
import { SectionHead } from '../components/ui'
import Icon from '../components/Icon'
import Jersey from '../components/Jersey'
import Squad, { SortControl } from '../components/Squad'
import WeeklyReport from '../components/WeeklyReport'
import { exportAttendance } from '../lib/exportXlsx'

// Share of counted marks that attended, across the sessions in one week.
function weekTurnout(sessions, attendance, from) {
  const t = turnoutBySession(sessions.filter((s) => s.date >= from && s.date <= addDays(from, 6)), attendance)
  const total = t.reduce((n, x) => n + x.total, 0)
  return total ? Math.round((t.reduce((n, x) => n + x.attended, 0) / total) * 100) : null
}

export default function Dashboard() {
  const data = useTeamData()
  const [draft, setDraft] = useState(null)
  const [editing, setEditing] = useState(false)
  const [pdfBusy, setPdfBusy] = useState(false)
  const [sort, setSort] = useState('pct')
  const t = draft ?? data.threshold
  const active = useMemo(() => data.players.filter((p) => p.active), [data.players])
  const rows = useMemo(() => active.map((p) => ({
    p, s: playerStats(p, data.sessions, data.attendance), k: playerStreaks(p, data.sessions, data.attendance),
  })), [active, data.sessions, data.attendance])

  async function saveTarget() {
    if (t !== data.threshold) await supabase.from('settings').update({ threshold: t }).eq('id', 1)
    setDraft(null); setEditing(false); data.reload()
  }
  async function seasonReport() {
    setPdfBusy(true)
    try { const { seasonPdf } = await import('../lib/exportPdf'); await seasonPdf(data) }
    finally { setPdfBusy(false) }
  }

  if (data.loading) return <PageSkeleton />

  const withPct = rows.filter((r) => r.s.overallPct !== null)
  const avg = withPct.length ? Math.round(withPct.reduce((n, r) => n + r.s.overallPct, 0) / withPct.length) : null
  const below = withPct.filter((r) => r.s.overallPct < t)
  const today = localToday()
  const wk = weekStart(today)
  const thisW = weekTurnout(data.sessions, data.attendance, wk)
  const lastW = weekTurnout(data.sessions, data.attendance, addDays(wk, -7))
  const last = chrono(data.sessions).at(-1)
  const lastT = last && turnoutBySession([last], data.attendance)[0]
  let headline
  if (!data.sessions.length) headline = 'No sessions marked yet. Mark the first one to get started.'
  else if (thisW === null) headline = lastW === null ? 'No sessions marked yet this week.' : `No sessions marked yet this week. Last week’s turnout was ${lastW}%.`
  else if (lastW === null || Math.abs(thisW - lastW) < 2) headline = `Turnout is steady at ${thisW}% this week.`
  else headline = `Turnout is ${thisW > lastW ? 'up' : 'down'} ${Math.abs(thisW - lastW)} points this week, at ${thisW}%.`
  const runs = [...rows].filter((r) => r.k.current > 0).sort((a, b) => b.k.current - a.k.current).slice(0, 5)

  return (
    <div>
      {data.error && <p className="mb-4 text-st-absent">{data.error}</p>}

      <div className="grid gap-x-14 gap-y-9 min-[1080px]:grid-cols-[330px_minmax(0,1fr)]">
        <section aria-label="Season summary" className="flex flex-col">
          <p className="text-[15px] text-muted">{parse(today).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          <h1 className="mt-1.5 text-balance text-[30px] font-semibold leading-[1.12] tracking-[-0.025em]">{headline}</h1>
          {last && <p className="mt-2 text-[15px] text-muted">Last was {last.type} on {parse(last.date).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })}. {lastT.attended} of {lastT.total} came.</p>}

          <div className="mt-7 flex items-end gap-4 min-[1080px]:mt-10 min-[1080px]:block">
            <div className="display tnum text-[104px] leading-[0.76] min-[1080px]:text-[168px]">{avg ?? '–'}{avg !== null && <small className="text-[0.5em]">%</small>}</div>
            <div className="min-[1080px]:mt-6">
              <p className="font-semibold leading-snug">Team average this season</p>
              <p className="text-[15px] text-muted">{data.sessions.length} session{data.sessions.length === 1 ? '' : 's'} marked</p>
            </div>
          </div>

          <div className="mt-8 hidden flex-wrap gap-2 lg:flex">
            <Link to="/admin/mark" className="btn-primary"><Icon name="mark" />Mark attendance</Link>
          </div>
        </section>

        <section className="min-w-0" aria-label="Squad">
          <SectionHead title="Squad"
            sub={below.length ? `${below.length} of ${withPct.length} below the ${t}% line` : withPct.length ? `Everyone is on or above the ${t}% line` : 'Jerseys fill up as sessions are marked'}
            aside={editing ? (
              <form className="flex items-center gap-2" onSubmit={(e) => { e.preventDefault(); saveTarget() }}>
                <label htmlFor="target" className="text-sm text-muted">Target %</label>
                <input id="target" type="number" min={0} max={100} autoFocus className="input min-h-10 w-[76px]"
                  value={t} onChange={(e) => setDraft(Math.max(0, Math.min(100, Number(e.target.value))))} />
                <button className="btn-ghost btn-sm">Save</button>
              </form>
            ) : (
              <button className="btn-ghost btn-sm" onClick={() => setEditing(true)}>
                <span aria-hidden className="w-4 border-t-2 border-chalk/70" />Target {t}%<Icon name="edit" className="h-4 w-4 text-muted" />
              </button>
            )} />
          <SortControl value={sort} onChange={setSort} className="mb-7 w-full sm:w-auto" />
          <Squad data={data} players={active} target={t} sort={sort} />
        </section>
      </div>

      <div className="mt-14 grid gap-x-10 gap-y-12 min-[1080px]:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <WeeklyReport data={data} linkTo={(d) => `/admin/sessions?date=${d}`} />

        <div className="min-w-0 space-y-12">
          <section>
            <SectionHead title="Turnout" sub={`Last ${Math.min(24, data.sessions.length)} sessions against the ${t}% line.`} />
            <TurnoutChart data={turnoutBySession(data.sessions, data.attendance)} threshold={t} />
          </section>

          {!!runs.length && (
            <section>
              <SectionHead title="Longest runs" sub="In a row without a miss. Excused doesn’t break a run." />
              <ul>
                {runs.map(({ p, k }) => (
                  <li key={p.id} className="flex items-center gap-3.5 border-t border-line py-2.5">
                    <Jersey player={p} className="h-auto w-8" />
                    <span className="min-w-0 flex-1 truncate font-medium">{p.name}</span>
                    <span className="text-sm text-muted">best {k.best}</span>
                    <span className="display tnum w-9 text-right text-[28px]">{k.current}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section>
            <SectionHead title="Season downloads" />
            <div className="grid grid-cols-2 gap-2">
              <button className="btn-ghost" onClick={() => exportAttendance(data)}><Icon name="down" />Excel</button>
              <button className="btn-ghost" onClick={seasonReport} disabled={pdfBusy}><Icon name="down" />{pdfBusy ? 'Making PDF' : 'PDF'}</button>
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
