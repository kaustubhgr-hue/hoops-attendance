import PageSkeleton from '../components/Skeleton'
import { useState } from 'react'
import { useAuth } from '../lib/auth'
import { useTeamData } from '../lib/useTeamData'
import { fmtDate, fmtPct, playerProgress, playerStats, STATUS_LABEL } from '../lib/stats'
import { Badge, JerseyTile, SeasonStrip, StatusKey, StatusTick } from '../components/ui'
import { mostImproved, playerBadges } from '../lib/streaks'
import { ProgressLine } from '../components/Charts'
import HoopGame from '../components/HoopGame'

export default function MyAttendance() {
  const { profile } = useAuth()
  const data = useTeamData()
  const [showAll, setShowAll] = useState(false)
  if (data.loading) return <PageSkeleton />
  const me = data.players.find((p) => p.id === profile.player_id)
  if (!me) return <p className="text-muted">Your player profile isn’t linked yet. Ask an admin to check your email on the roster.</p>

  const s = playerStats(me, data.sessions, data.attendance)
  const t = data.threshold
  const low = s.overallPct !== null && s.overallPct < t
  const progress = playerProgress(me, data.sessions, data.attendance)
  const mi = mostImproved(data.players.filter((p) => p.active), data.sessions, data.attendance)
  const { current, best, badges } = playerBadges(me, data.sessions, data.attendance, mi)
  const history = [...progress].reverse()
  // Sessions needed in a row to reach the target.
  let needed = 0
  if (low) { let a = s.overall.attended, n = s.overall.total; while ((a / n) * 100 < t && needed < 200) { a++; n++; needed++ } }

  return (
    <div className="space-y-8">
      <section className="flex items-center gap-4">
        <JerseyTile number={me.jersey_number} name={me.name} size="lg" />
        <div>
          <h1 className="display text-4xl tracking-wide">{me.name}</h1>
          <p className="text-muted">{me.position || 'Player'}</p>
        </div>
      </section>

      <section className="pebble grid gap-6 rounded-lg border border-line bg-panel p-5 sm:grid-cols-[auto_1fr]">
        <div className="sm:border-r sm:border-line sm:pr-8">
          <div className={`display tnum text-[6.5rem] ${low ? 'text-st-absent' : 'text-chalk'}`}>
            {s.overallPct ?? '–'}<span className="text-5xl text-muted">{s.overallPct === null ? '' : '%'}</span>
          </div>
          <p className="text-muted">Overall, {s.overall.attended} of {s.overall.total} sessions</p>
          <p className={`mt-2 font-semibold ${low ? 'text-st-absent' : 'text-st-present'}`}>
            {s.overallPct === null ? `Target is ${t}%.` : low ? `${needed} straight session${needed === 1 ? '' : 's'} gets you back to ${t}%.` : `On target (${t}%).`}
          </p>
        </div>
        <div className="grid content-center gap-5">
          <div className="grid grid-cols-2 gap-4">
            <div><div className="display tnum text-4xl">{fmtPct(s.practicePct)}</div><div className="text-sm text-muted">Practice, {s.practice.attended} of {s.practice.total}</div></div>
            <div><div className="display tnum text-4xl">{fmtPct(s.matchPct)}</div><div className="text-sm text-muted">Match, {s.match.attended} of {s.match.total}</div></div>
          </div>
          <div>
            <SeasonStrip playerId={me.id} sessions={data.sessions} attendance={data.attendance} limit={40} />
            {s.prior.total > 0 && <p className="mt-2 text-sm text-muted">Earlier this season: {s.prior.attended} of {s.prior.total}, included in overall.</p>}
          </div>
        </div>
      </section>

      <section className="grid gap-5 rounded-lg border border-line bg-panel p-5 sm:grid-cols-[auto_1fr]">
        <div className="flex gap-8 sm:border-r sm:border-line sm:pr-8">
          <div><div className="display tnum text-5xl">{current}</div><div className="text-sm text-muted">In a row now</div></div>
          <div><div className="display tnum text-5xl">{best}</div><div className="text-sm text-muted">Best run</div></div>
        </div>
        <div>
          <h2 className="mb-2 font-semibold">Badges</h2>
          <div className="flex flex-wrap gap-2">
            {badges.length ? badges.map((b) => <Badge key={b.id} badge={b} />)
              : <p className="text-sm text-muted">Make five sessions in a row to earn your first badge.</p>}
          </div>
        </div>
      </section>

      <section className="card min-w-0">
        <h2 className="mb-3 text-lg font-semibold">Your attendance over time</h2>
        <ProgressLine points={progress} threshold={t} />
      </section>

      <section>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Session log</h2>
          <StatusKey />
        </div>
        <ul className="divide-y divide-line rounded-lg border border-line bg-panel">
          {(showAll ? history : history.slice(0, 8)).map((h) => (
            <li key={h.session.id} className="flex items-center gap-3 px-4 py-3">
              <StatusTick status={h.status} />
              <div className="flex-1">
                <div>{fmtDate(h.session.date)}</div>
                <div className="text-sm text-muted"><span className="capitalize">{h.session.type}</span>{h.session.notes ? `, ${h.session.notes}` : ''}</div>
              </div>
              <span className="font-semibold">{STATUS_LABEL[h.status]}</span>
            </li>
          ))}
          {!history.length && <li className="px-4 py-10 text-center text-muted">Nothing marked yet. Your sessions show up here after practice.</li>}
        </ul>
        {history.length > 8 && (
          <button className="btn-ghost mt-3 w-full" onClick={() => setShowAll(!showAll)}>
            {showAll ? 'Show recent only' : `Show all ${history.length} sessions`}
          </button>
        )}
      </section>

      <HoopGame className="max-w-xl" />
    </div>
  )
}
