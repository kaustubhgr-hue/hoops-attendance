import PageSkeleton from '../components/Skeleton'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useTeamData } from '../lib/useTeamData'
import { turnoutBySession } from '../lib/stats'
import TeamTable, { useTeamStats } from '../components/TeamTable'
import { TurnoutChart } from '../components/Charts'
import { PageTitle } from '../components/ui'
import { exportAttendance } from '../lib/exportXlsx'
import WeeklyReport from '../components/WeeklyReport'

function Figure({ value, label, tone = 'text-chalk' }) {
  return (
    <div>
      <div className={`display tnum text-4xl ${tone}`}>{value}</div>
      <div className="text-sm text-muted">{label}</div>
    </div>
  )
}

export default function Dashboard() {
  const data = useTeamData()
  const active = data.players.filter((p) => p.active)
  const rows = useTeamStats({ ...data, players: active })
  const [draft, setDraft] = useState(null)
  const t = draft ?? data.threshold
  const below = rows.filter((r) => r.overallPct !== null && r.overallPct < t)
  const withPct = rows.filter((r) => r.overallPct !== null)
  const avg = withPct.length ? Math.round(withPct.reduce((s, r) => s + r.overallPct, 0) / withPct.length) : null

  const [pdfBusy, setPdfBusy] = useState(false)

  async function seasonReport() {
    setPdfBusy(true)
    try { const { seasonPdf } = await import('../lib/exportPdf'); await seasonPdf(data) }
    finally { setPdfBusy(false) }
  }

  async function saveTarget() {
    await supabase.from('settings').update({ threshold: t }).eq('id', 1)
    setDraft(null); data.reload()
  }

  if (data.loading) return <PageSkeleton />
  return (
    <div className="space-y-8">
      {data.error && <p className="text-st-absent">{data.error}</p>}
      <PageTitle aside={
        <div className="flex flex-wrap gap-2">
          <button className="btn-ghost" onClick={() => exportAttendance(data)}>Excel</button>
          <button className="btn-ghost" onClick={seasonReport} disabled={pdfBusy}>{pdfBusy ? 'Making PDF' : 'Season PDF'}</button>
          <Link to="/admin/mark" className="btn-primary">Mark attendance</Link>
        </div>
      }>Overview</PageTitle>

      <section className="pebble grid gap-6 rounded-lg border border-line bg-panel p-5 md:grid-cols-[auto_1fr]">
        <div className="md:border-r md:border-line md:pr-8">
          <div className="display tnum text-[5.5rem] text-chalk">{avg ?? '–'}<span className="text-4xl text-muted">{avg === null ? '' : '%'}</span></div>
          <div className="text-muted">Team average attendance</div>
        </div>
        <div className="grid grid-cols-3 content-center gap-4">
          <Figure value={active.length} label="Players" />
          <Figure value={data.sessions.length} label="Sessions marked" />
          <Figure value={below.length} label={`Below ${t}%`} tone={below.length ? 'text-st-absent' : 'text-chalk'} />
        </div>
      </section>

      <WeeklyReport data={data} />

      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <section className="card min-w-0">
          <h2 className="mb-3 text-lg font-semibold">Turnout by session</h2>
          <TurnoutChart data={turnoutBySession(data.sessions, data.attendance)} threshold={t} />
        </section>
        <section className="card flex min-w-0 flex-col">
          <h2 className="text-lg font-semibold">Needs attention</h2>
          <p className="mb-3 text-sm text-muted">Players under the attendance target.</p>
          <ul className="mb-4 flex-1 space-y-2">
            {below.sort((a, b) => a.overallPct - b.overallPct).map((r) => (
              <li key={r.player.id} className="flex justify-between">
                <span>{r.player.name}</span>
                <span className="tnum font-semibold text-st-absent">{r.overallPct}%</span>
              </li>
            ))}
            {!below.length && <li className="text-muted">Everyone is on target.</li>}
          </ul>
          <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3 text-sm">
            <label htmlFor="target" className="text-muted">Target</label>
            <input id="target" type="number" min={0} max={100} className="input w-20 min-h-9"
              value={t} onChange={(e) => setDraft(Math.max(0, Math.min(100, Number(e.target.value))))} />
            <span className="text-muted">%</span>
            {draft !== null && draft !== data.threshold && <button className="btn-ghost min-h-9" onClick={saveTarget}>Save target</button>}
          </div>
        </section>
      </div>

      <TeamTable rows={rows} threshold={t} sessions={data.sessions} attendance={data.attendance} />
    </div>
  )
}
