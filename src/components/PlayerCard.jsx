import { useState } from 'react'
import { fmtDate, playerProgress, playerStats, STATUS_LABEL } from '../lib/stats'
import { mostImproved, playerBadges } from '../lib/streaks'
import { Badge, JerseyTile, SectionHead, StatusKey, StatusTick } from './ui'
import { ProgressLine } from './Charts'

// Sessions in a row needed to climb back to the target.
function needed(s, t) {
  if (s.overallPct === null || s.overallPct >= t) return 0
  let a = s.overall.attended, n = s.overall.total, k = 0
  while ((a / n) * 100 < t && k < 200) { a++; n++; k++ }
  return k
}

// The full player card: headline %, splits, runs, badges, trend and session log.
// `self` words it for the signed-in player ("you"), otherwise by first name.
export default function PlayerCard({ player, data, self = false, logLimit = 8 }) {
  const [showAll, setShowAll] = useState(false)
  const t = data.threshold
  const s = playerStats(player, data.sessions, data.attendance)
  const low = s.overallPct !== null && s.overallPct < t
  const need = needed(s, t)
  const mi = mostImproved(data.players.filter((p) => p.active), data.sessions, data.attendance)
  const { current, best, badges } = playerBadges(player, data.sessions, data.attendance, mi)
  const progress = playerProgress(player, data.sessions, data.attendance)
  const history = [...progress].reverse()
  const who = self ? 'you' : player.name.split(' ')[0]
  const pct = (v) => (v === null ? '–' : `${v}%`)

  return (
    <div>
      <article className="@container relative overflow-hidden rounded-[18px] border border-line bg-panel p-[22px]">
        {player.jersey_number != null && (
          <span aria-hidden className="watermark tnum absolute -bottom-10 -right-2.5 text-[260px]">{player.jersey_number}</span>
        )}
        <div className="relative flex items-center gap-3.5">
          <JerseyTile number={player.jersey_number} name={player.name} size="lg" />
          <div className="min-w-0">
            <h2 className="display text-[40px]">{player.name}</h2>
            <p className="mt-1 text-muted">{[player.jersey_number != null && `#${player.jersey_number}`, player.position].filter(Boolean).join(', ') || 'Player'}</p>
          </div>
        </div>
        <div className="relative mt-[22px] grid gap-[18px] @[700px]:grid-cols-[auto_minmax(0,1fr)] @[700px]:items-end">
          <div>
            <div className={`display tnum text-[118px] ${low ? 'text-st-absent' : ''}`}>
              {s.overallPct ?? '–'}<span className="text-5xl text-muted">{s.overallPct === null ? '' : '%'}</span>
            </div>
            <div className="text-muted">Overall, {s.overall.attended} of {s.overall.total} sessions</div>
            <div className={`mt-2 font-semibold ${low ? 'text-st-absent' : 'text-st-present'}`}>
              {s.overallPct === null ? `Target is ${t}%.` : low ? `${need} straight session${need === 1 ? '' : 's'} gets ${who} back to ${t}%.` : `On target (${t}%).`}
            </div>
          </div>
          <div className="grid grid-cols-3 border-t border-line">
            <div className="pt-3"><div className="display tnum text-[34px]">{pct(s.practicePct)}</div><span className="mt-1 block text-[13px] text-muted">Practice, {s.practice.attended}/{s.practice.total}</span></div>
            <div className="border-l border-line pl-3.5 pt-3"><div className="display tnum text-[34px]">{pct(s.matchPct)}</div><span className="mt-1 block text-[13px] text-muted">Match, {s.match.attended}/{s.match.total}</span></div>
            <div className="border-l border-line pl-3.5 pt-3"><div className="display tnum text-[34px]">{s.prior.attended}/{s.prior.total}</div><span className="mt-1 block text-[13px] text-muted">Earlier this season</span></div>
          </div>
        </div>
      </article>

      <section className="mt-7 grid grid-cols-[auto_auto] items-center gap-x-7 gap-y-3 sm:grid-cols-[auto_auto_minmax(0,1fr)]">
        <div><div className="display tnum text-[64px]">{current}</div><span className="block text-sm text-muted">In a row now</span></div>
        <div><div className="display tnum text-[64px]">{best}</div><span className="block text-sm text-muted">Best run</span></div>
        <div className="col-span-2 flex flex-wrap gap-2 sm:col-span-1">
          {badges.length ? badges.map((b) => <Badge key={b.id} badge={b} />)
            : <span className="text-muted">Make five sessions in a row to earn a first badge.</span>}
        </div>
      </section>

      <section className="mt-8 min-w-0">
        <SectionHead title="Attendance over time" sub="Overall % after each session, including earlier-season totals." />
        <ProgressLine points={progress} threshold={t} />
      </section>

      <section className="mt-8">
        <SectionHead title="Sessions" aside={<StatusKey />} />
        <ul className="border-t border-line">
          {(showAll ? history : history.slice(0, logLimit)).map((h) => (
            <li key={h.session.id} className="flex items-center gap-3 border-b border-line py-2.5">
              <StatusTick status={h.status} />
              <div className="min-w-0 flex-1">
                <div>{fmtDate(h.session.date)}</div>
                <div className="text-[13px] text-muted"><span className="capitalize">{h.session.type}</span>{h.session.notes ? `, ${h.session.notes}` : ''}</div>
              </div>
              <b className="font-semibold">{STATUS_LABEL[h.status]}</b>
            </li>
          ))}
          {!history.length && <li className="py-10 text-center text-muted">Nothing marked yet. Sessions show up here after practice.</li>}
        </ul>
        {history.length > logLimit && (
          <button className="btn-ghost mt-3 w-full" onClick={() => setShowAll(!showAll)}>
            {showAll ? 'Show recent only' : `Show all ${history.length} sessions`}
          </button>
        )}
      </section>
    </div>
  )
}
