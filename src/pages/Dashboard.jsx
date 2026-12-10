import PageSkeleton from '../components/Skeleton'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useTeamData } from '../lib/useTeamData'
import { chrono, playerStats, turnoutBySession } from '../lib/stats'
import { playerStreaks } from '../lib/streaks'
import { addDays, localToday, parse, weekStart } from '../lib/dates'
import { TurnoutChart } from '../components/Charts'
import { Figures, Gauge, JerseyTile, SectionHead } from '../components/ui'
import Icon from '../components/Icon'
import WeekStrip from '../components/WeekStrip'
import WeeklyReport from '../components/WeeklyReport'
import RosterCards, { SortControl } from '../components/RosterCards'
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
  const [pdfBusy, setPdfBusy] = useState(false)
  const [sort, setSort] = useState('pct')
  const t = draft ?? data.threshold
  const active = useMemo(() => data.players.filter((p) => p.active), [data.players])
  const rows = useMemo(() => active.map((p) => ({
    p, s: playerStats(p, data.sessions, data.attendance), k: playerStreaks(p, data.sessions, data.attendance),
  })), [active, data.sessions, data.attendance])

  async function saveTarget() {
    await supabase.from('settings').update({ threshold: t }).eq('id', 1)
    setDraft(null); data.reload()
  }
  async function seasonReport() {
    setPdfBusy(true)
    try { const { seasonPdf } = await import('../lib/exportPdf'); await seasonPdf(data) }
    finally { setPdfBusy(false) }
  }

  if (data.loading) return <PageSkeleton />

  const withPct = rows.filter((r) => r.s.overallPct !== null)
  const avg = withPct.length ? Math.round(withPct.reduce((n, r) => n + r.s.overallPct, 0) / withPct.length) : null
  const below = withPct.filter((r) => r.s.overallPct < t).sort((a, b) => a.s.overallPct - b.s.overallPct)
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
  const runs = [...rows].filter((r) => r.k.current > 0).sort((a, b) => b.k.current - a.k.current).slice(0, 4)

  return (
    <div>
      {data.error && <p className="mb-4 text-st-absent">{data.error}</p>}

      <section aria-label="Season summary" className="grid items-center gap-x-10 gap-y-2 min-[880px]:grid-cols-[minmax(0,460px)_minmax(0,1fr)]">
        <Gauge value={avg} target={t} caption="Team average attendance, season to date" />
        <div>
          <div className="text-[15px] text-muted">{parse(today).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</div>
          <h1 className="mb-2 mt-1 text-[30px] font-semibold leading-[1.15] tracking-[-0.01em]">{headline}</h1>
          {last && <p className="text-muted">Last session: {parse(last.date).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })} {last.type}, {lastT.attended} of {lastT.total} came.</p>}
          <Figures className="my-[22px]" items={[
            [active.length, 'Players'],
            [data.sessions.length, 'Sessions marked'],
            [below.length, `Below ${t}%`, below.length > 0],
          ]} />
          <div className="flex flex-wrap gap-2">
            <Link to="/admin/mark" className="btn-primary"><Icon name="mark" />Mark attendance</Link>
            <button className="btn-ghost" onClick={() => exportAttendance(data)}><Icon name="down" />Excel</button>
            <button className="btn-ghost" onClick={seasonReport} disabled={pdfBusy}><Icon name="down" />{pdfBusy ? 'Making PDF' : 'Season PDF'}</button>
          </div>
        </div>
      </section>

      <section className="mt-10">
        <SectionHead title="This week" sub="Share of the squad that came to each session. Tap a day for who came." />
        <WeekStrip sessions={data.sessions} attendance={data.attendance} from={wk} linkTo={(d) => `/admin/sessions?date=${d}`} />
      </section>

      <div className="mt-10"><WeeklyReport data={data} /></div>

      <div className="mt-10 grid gap-10 min-[1080px]:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <section className="min-w-0">
          <SectionHead title="Turnout by session" sub={`The dashed line is the ${t}% target.`} />
          <TurnoutChart data={turnoutBySession(data.sessions, data.attendance)} threshold={t} />
        </section>
        <section className="min-w-0">
          <SectionHead title="Below target" sub={`The tick on each bar is ${t}%.`} />
          <ul className="border-t border-line">
            {below.map(({ p, s }) => (
              <li key={p.id} className="flex min-h-[60px] items-center gap-3 border-b border-line px-1 py-2">
                <JerseyTile number={p.jersey_number} name={p.name} size="sm" />
                <span className="min-w-0 flex-1">
                  <b className="block truncate font-semibold">{p.name}</b>
                  <span className="relative mt-1.5 block h-1.5 rounded-full bg-line">
                    <span className="absolute inset-y-0 left-0 rounded-full bg-st-absent" style={{ width: `${s.overallPct}%` }} />
                    <span className="absolute -top-1 h-3.5 w-0.5 rounded-sm bg-chalk" style={{ left: `${t}%` }} />
                  </span>
                </span>
                <span className="display tnum text-[30px] text-st-absent">{s.overallPct}%</span>
              </li>
            ))}
            {!below.length && <li className="border-b border-line py-3.5 text-muted">Everyone is on target.</li>}
          </ul>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
            <label htmlFor="target" className="text-muted">Target</label>
            <input id="target" type="number" min={0} max={100} className="input min-h-9 w-20"
              value={t} onChange={(e) => setDraft(Math.max(0, Math.min(100, Number(e.target.value))))} />
            <span className="text-muted">%</span>
            {draft !== null && draft !== data.threshold && <button className="btn-ghost btn-sm" onClick={saveTarget}>Save target</button>}
          </div>
        </section>
      </div>

      {!!runs.length && (
        <section className="mt-10">
          <SectionHead title="Longest current runs" sub="Sessions in a row without a miss. Excused doesn’t break a run." />
          <div className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-2">
            {runs.map(({ p, k }) => (
              <div key={p.id} className="rounded-xl bg-panel p-3.5">
                <div className="display tnum text-[54px]">{k.current}<small className="ml-1 text-xl text-muted">in a row</small></div>
                <b className="mt-2 block font-semibold">{p.name}</b>
                <span className="text-[13px] text-muted">Best run {k.best}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="mt-10">
        <SectionHead title="Roster" sub="Tap a player for their card." aside={<SortControl value={sort} onChange={setSort} />} />
        <RosterCards data={data} players={active} sort={sort} />
      </section>
    </div>
  )
}
