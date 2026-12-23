import { useState } from 'react'
import { fmtDate, playerProgress, playerStats, STATUS_LABEL } from '../lib/stats'
import { mostImproved, playerBadges } from '../lib/streaks'
import { Badge, SeasonStrip, SectionHead, StatusKey, StatusTick } from './ui'
import Jersey, { levelAt } from './Jersey'
import { ProgressLine } from './Charts'

// Sessions in a row needed to climb back to the target.
function needed(s, t) {
  if (s.overallPct === null || s.overallPct >= t) return 0
  let a = s.overall.attended, n = s.overall.total, k = 0
  while ((a / n) * 100 < t && k < 200) { a++; n++; k++ }
  return k
}

const Split = ({ value, label, sub }) => (
  <div className="rounded-2xl bg-raised px-3.5 pb-3 pt-3.5">
    <dd className="display tnum text-[32px]">{value}</dd>
    <dt className="mt-1.5 text-sm font-medium">{label}<span className="block text-[13px] font-normal text-muted">{sub}</span></dt>
  </div>
)

// Everything about one player: jersey filled to their attendance, splits, runs, badges, trend and session log.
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
    <div className="@container">
      <div className="grid gap-x-14 gap-y-10 @[820px]:grid-cols-2">
        <div className="min-w-0">
          <h1 className="text-[30px] font-semibold leading-[1.1] tracking-[-0.025em]">{player.name}</h1>
          <p className="mt-1 text-muted">{[player.jersey_number != null && `#${player.jersey_number}`, player.position].filter(Boolean).join(', ') || 'Player'}</p>

          <div className="mt-6 flex items-center gap-6">
            <span className="relative shrink-0">
              <Jersey player={player} pct={s.overallPct} className="h-auto w-[132px] @[480px]:w-[156px]" />
              <span aria-hidden className="absolute -inset-x-2 border-t-2 border-chalk/80" style={{ top: `${levelAt(t) * 100}%` }} />
            </span>
            <div className="min-w-0">
              <div className={`display tnum text-[88px] @[480px]:text-[108px] ${low ? 'text-st-absent' : ''}`}>
                {s.overallPct ?? '–'}{s.overallPct !== null && <small className="text-[0.5em]">%</small>}
              </div>
              <p className="mt-2 text-muted">{s.overall.attended} of {s.overall.total} sessions</p>
              <p className="mt-1 text-[15px] font-semibold leading-snug">
                {s.overallPct === null ? `Target is ${t}%.` : low ? `${need} straight session${need === 1 ? '' : 's'} gets ${who} back to ${t}%.` : `On target. The line is ${t}%.`}
              </p>
            </div>
          </div>

          <dl className="mt-7 grid grid-cols-3 gap-2">
            <Split value={pct(s.practicePct)} label="Practice" sub={`${s.practice.attended} of ${s.practice.total}`} />
            <Split value={pct(s.matchPct)} label="Match" sub={`${s.match.attended} of ${s.match.total}`} />
            <Split value={pct(s.prior.total ? Math.round((s.prior.attended / s.prior.total) * 100) : null)} label="Earlier" sub={`${s.prior.attended} of ${s.prior.total}`} />
          </dl>

          <section className="mt-9">
            <SectionHead title={current > 0 ? `${current} in a row` : 'No run going'} sub={best > 0 ? `Best run is ${best}.` : 'Come to the next one to start a run.'} />
            <SeasonStrip playerId={player.id} sessions={data.sessions} attendance={data.attendance} />
            <div className="mt-5 flex flex-wrap gap-2">
              {badges.length ? badges.map((b) => <Badge key={b.id} badge={b} />)
                : <span className="text-[15px] text-muted">Five sessions in a row earns a first badge.</span>}
            </div>
          </section>
        </div>

        <div className="min-w-0 space-y-10">
          <section>
            <SectionHead title="Over the season" sub="Overall attendance after each session." />
            <ProgressLine points={progress} threshold={t} />
          </section>

          <section>
            <SectionHead title="Session log" />
            <div className="mb-3"><StatusKey /></div>
            <ul>
              {(showAll ? history : history.slice(0, logLimit)).map((h) => (
                <li key={h.session.id} className="flex items-center gap-3.5 border-t border-line py-3">
                  <StatusTick status={h.status} className="h-5 items-center" />
                  <div className="min-w-0 flex-1">
                    <div className="font-medium">{fmtDate(h.session.date)}</div>
                    <div className="truncate text-sm text-muted"><span className="capitalize">{h.session.type}</span>{h.session.notes ? `, ${h.session.notes}` : ''}</div>
                  </div>
                  <span className="text-[15px] font-medium">{STATUS_LABEL[h.status]}</span>
                </li>
              ))}
              {!history.length && <li className="py-8 text-muted">Nothing marked yet. Sessions show up here after practice.</li>}
            </ul>
            {history.length > logLimit && (
              <button className="btn-ghost mt-2 w-full" onClick={() => setShowAll(!showAll)}>
                {showAll ? 'Show recent only' : `Show all ${history.length} sessions`}
              </button>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}
