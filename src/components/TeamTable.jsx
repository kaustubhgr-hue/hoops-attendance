import { useMemo, useState } from 'react'
import { fmtPct, playerProgress, playerStats, STATUS_LABEL } from '../lib/stats'
import { mostImproved, playerBadges } from '../lib/streaks'
import { Badge, JerseyTile, Pct, SeasonStrip, Segmented, StatusKey } from './ui'
import { ProgressLine } from './Charts'
import Icon from './Icon'

function PlayerCard({ r, threshold, sessions, attendance, info }) {
  return (
    <div className="grid gap-5 border-t border-line bg-court/40 px-4 py-5 md:grid-cols-[1fr_1.3fr]">
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-3">
          <div><div className="display tnum text-3xl">{info.current}</div><div className="text-sm text-muted">Current streak</div></div>
          <div><div className="display tnum text-3xl">{info.best}</div><div className="text-sm text-muted">Best streak</div></div>
          <div><div className="display tnum text-3xl">{r.prior.attended}<span className="text-lg text-muted">/{r.prior.total}</span></div><div className="text-sm text-muted">Earlier season</div></div>
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
          {Object.entries(r.tally).map(([k, v]) => <span key={k}><span className="tnum font-semibold text-chalk">{v}</span> {STATUS_LABEL[k].toLowerCase()}</span>)}
        </div>
        <SeasonStrip playerId={r.player.id} sessions={sessions} attendance={attendance} limit={60} />
        <div className="flex flex-wrap gap-2">
          {info.badges.length ? info.badges.map((b) => <Badge key={b.id} badge={b} />) : <span className="text-sm text-muted">No badges yet. Five sessions in a row earns the first one.</span>}
        </div>
      </div>
      <div className="min-w-0">
        <ProgressLine points={playerProgress(r.player, sessions, attendance)} threshold={threshold} />
      </div>
    </div>
  )
}

export function useTeamStats({ players, sessions, attendance }) {
  return useMemo(
    () => players.map((p) => ({ player: p, ...playerStats(p, sessions, attendance) })),
    [players, sessions, attendance],
  )
}

const sorters = {
  pct: (a, b) => (b.overallPct ?? -1) - (a.overallPct ?? -1),
  name: (a, b) => a.player.name.localeCompare(b.player.name),
  number: (a, b) => (a.player.jersey_number ?? 999) - (b.player.jersey_number ?? 999),
}

export default function TeamTable({ rows, threshold, highlightId, sessions, attendance }) {
  const [sort, setSort] = useState('pct')
  const [open, setOpen] = useState(null)
  const sorted = [...rows].sort(sorters[sort])
  const info = useMemo(() => {
    const mi = mostImproved(rows.map((r) => r.player), sessions, attendance)
    return Object.fromEntries(rows.map((r) => [r.player.id, playerBadges(r.player, sessions, attendance, mi)]))
  }, [rows, sessions, attendance])
  return (
    <section>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div><h2 className="text-lg font-semibold">Roster</h2><p className="text-sm text-muted">Tap a player for streaks, badges and their trend.</p></div>
        <Segmented value={sort} onChange={setSort} options={[['pct', 'Attendance'], ['name', 'Name'], ['number', 'Number']]} />
      </div>
      <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-panel">
        {sorted.map((r) => {
          const low = r.overallPct !== null && r.overallPct < threshold
          return (
            <li key={r.player.id} className={r.player.id === highlightId ? 'bg-raised' : ''}>
              <button type="button" aria-expanded={open === r.player.id} onClick={() => setOpen(open === r.player.id ? null : r.player.id)}
                className="grid w-full grid-cols-[auto_1fr_auto] items-center gap-x-4 gap-y-2 px-4 py-3 text-left hover:bg-raised/60 md:grid-cols-[auto_minmax(10rem,1fr)_auto_9rem_5rem_1.25rem]">
              <JerseyTile number={r.player.jersey_number} name={r.player.name} />
              <div className="min-w-0">
                <div className="truncate font-semibold">
                  {r.player.name}{r.player.id === highlightId && <span className="ml-2 text-sm font-normal text-leather">You</span>}
                </div>
                <div className="text-sm text-muted">
                  {r.player.position ? `${r.player.position}, ` : ''}{r.overall.attended} of {r.overall.total}
                  {low && <span className="text-st-absent">, below target</span>}
                  {info[r.player.id].current >= 3 && <span>, {info[r.player.id].current} in a row</span>}
                </div>
              </div>
              <Pct value={r.overallPct} threshold={threshold} className="text-4xl md:order-last md:text-right" />
              <div className="col-span-3 md:col-span-1"><SeasonStrip playerId={r.player.id} sessions={sessions} attendance={attendance} /></div>
              <div className="col-span-3 flex gap-4 text-sm text-muted md:col-span-1 md:block md:space-y-0.5">
                <div>Practice <span className="tnum font-semibold text-chalk">{fmtPct(r.practicePct)}</span></div>
                <div>Match <span className="tnum font-semibold text-chalk">{fmtPct(r.matchPct)}</span></div>
              </div>
              <Icon name="chevron" className={`hidden h-5 w-5 text-muted transition-transform md:block md:order-last ${open === r.player.id ? 'rotate-180' : ''}`} />
              </button>
              <div className={`grid transition-[grid-template-rows] duration-300 ${open === r.player.id ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
                <div className="overflow-hidden">
                  {open === r.player.id && <PlayerCard r={r} threshold={threshold} sessions={sessions} attendance={attendance} info={info[r.player.id]} />}
                </div>
              </div>
            </li>
          )
        })}
        {!sorted.length && <li className="px-4 py-10 text-center text-muted">No players on the roster yet.</li>}
      </ul>
      <div className="mt-3 space-y-2">
        <StatusKey />
        <p className="text-sm text-muted">
          Overall includes totals from earlier in the season. Practice and match cover sessions marked here. Excused never counts against a player.
        </p>
      </div>
    </section>
  )
}
