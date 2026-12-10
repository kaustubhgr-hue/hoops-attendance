import { useMemo, useState } from 'react'
import { playerStats } from '../lib/stats'
import { playerStreaks } from '../lib/streaks'
import { SeasonStrip, Segmented, Sheet, StatusKey } from './ui'
import PlayerCard from './PlayerCard'

const sorters = {
  pct: (a, b) => (b.s.overallPct ?? -1) - (a.s.overallPct ?? -1),
  name: (a, b) => a.p.name.localeCompare(b.p.name),
  number: (a, b) => (a.p.jersey_number ?? 999) - (b.p.jersey_number ?? 999),
}

export function SortControl({ value, onChange }) {
  return <Segmented label="Sort players" value={value} onChange={onChange} options={[['pct', 'Attendance'], ['name', 'Name'], ['number', 'Number']]} />
}

// Trading-card grid of the squad. Tapping a card opens the full player card.
export default function RosterCards({ data, players, sort = 'pct', highlightId, sheetActions }) {
  const [open, setOpen] = useState(null)
  const t = data.threshold
  const rows = useMemo(() => players.map((p) => ({
    p, s: playerStats(p, data.sessions, data.attendance), k: playerStreaks(p, data.sessions, data.attendance),
  })).sort(sorters[sort]), [players, data.sessions, data.attendance, sort])
  const openPlayer = data.players.find((p) => p.id === open)

  return (
    <>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-3">
        {rows.map(({ p, s, k }) => {
          const low = s.overallPct !== null && s.overallPct < t
          const me = p.id === highlightId
          return (
            <button key={p.id} type="button" onClick={() => setOpen(p.id)}
              className={`relative grid min-h-[196px] gap-3.5 overflow-hidden rounded-2xl border bg-panel p-[18px] text-left transition-colors hover:border-muted ${me ? 'border-leather' : 'border-line'}`}>
              {p.jersey_number != null && <span aria-hidden className="watermark tnum absolute -right-1.5 -top-3.5 text-[150px]">{p.jersey_number}</span>}
              <span className="relative">
                <b className="block text-[19px] font-semibold">{p.name}{me && <span className="font-normal text-leather"> (you)</span>}</b>
                <span className="text-sm text-muted">{[p.jersey_number != null && `#${p.jersey_number}`, p.position].filter(Boolean).join(', ') || 'Player'}</span>
              </span>
              <span className="relative flex items-end justify-between gap-3">
                <span className={`display tnum text-[56px] ${low ? 'text-st-absent' : ''}`}>
                  {s.overallPct ?? '–'}<small className="text-2xl text-muted">{s.overallPct === null ? '' : '%'}</small>
                </span>
                {low ? <span className="rounded-full border border-st-absent/45 px-2.5 py-0.5 text-[13px] font-semibold text-st-absent">Below target</span>
                  : k.current >= 5 ? <span className="rounded-full border border-leather/45 px-2.5 py-0.5 text-[13px] font-semibold text-leather">{k.current} in a row</span> : null}
              </span>
              <span className="relative flex items-end justify-between gap-3">
                <SeasonStrip playerId={p.id} sessions={data.sessions} attendance={data.attendance} />
                <span className="tnum shrink-0 text-[13px] text-muted">{s.overall.attended} of {s.overall.total}</span>
              </span>
            </button>
          )
        })}
      </div>
      {!rows.length && <p className="py-10 text-center text-muted">No players on the roster yet.</p>}
      <div className="mt-4 space-y-2">
        <StatusKey />
        <p className="text-sm text-muted">Overall includes totals from earlier in the season. Excused never counts against a player.</p>
      </div>
      {openPlayer && (
        <Sheet label={openPlayer.name} onClose={() => setOpen(null)} actions={sheetActions?.(openPlayer, () => setOpen(null))}>
          <PlayerCard player={openPlayer} data={data} self={openPlayer.id === highlightId} logLimit={6} />
        </Sheet>
      )}
    </>
  )
}
