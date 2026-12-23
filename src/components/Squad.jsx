import { useMemo, useState } from 'react'
import { playerStats } from '../lib/stats'
import { Segmented, Sheet } from './ui'
import Jersey, { levelAt } from './Jersey'
import PlayerCard from './PlayerCard'

const sorters = {
  pct: (a, b) => (b.s.overallPct ?? -1) - (a.s.overallPct ?? -1),
  name: (a, b) => a.p.name.localeCompare(b.p.name),
  number: (a, b) => (a.p.jersey_number ?? 999) - (b.p.jersey_number ?? 999),
}

export function shortName(name) {
  const parts = name.trim().split(/\s+/)
  return parts.length > 1 ? `${parts[0]} ${parts.at(-1)[0]}.` : parts[0]
}

export function SortControl({ value, onChange, className }) {
  return <Segmented label="Sort players" className={className} value={value} onChange={onChange} options={[['pct', 'Attendance'], ['name', 'Name'], ['number', 'Number']]} />
}

// The squad's jerseys, each filled to that player's attendance, with the target running across every row.
export default function Squad({ data, players, target = data.threshold, sort = 'pct', highlightId, className = 'grid-cols-4 sm:grid-cols-5 md:grid-cols-6' }) {
  const [open, setOpen] = useState(null)
  const rows = useMemo(() => players.map((p) => ({ p, s: playerStats(p, data.sessions, data.attendance) })).sort(sorters[sort]),
    [players, data.sessions, data.attendance, sort])
  const openPlayer = data.players.find((p) => p.id === open)

  if (!rows.length) return <p className="py-10 text-center text-muted">No players on the roster yet.</p>
  return (
    <>
      <div className={`grid gap-y-5 ${className}`}>
        {rows.map(({ p, s }) => {
          const low = s.overallPct !== null && s.overallPct < target
          return (
            <button key={p.id} type="button" onClick={() => setOpen(p.id)}
              aria-label={`${p.name}, ${s.overallPct === null ? 'no sessions yet' : `${s.overallPct} percent${low ? ', below target' : ''}`}. Open card.`}
              className="group min-w-0 rounded-2xl text-center">
              <span className="relative block">
                <Jersey player={p} pct={s.overallPct} className="mx-auto h-auto w-[66px] transition-transform duration-200 group-hover:-translate-y-1 group-active:scale-95 sm:w-[76px]" />
                <span aria-hidden className="absolute inset-x-0 border-t-[1.5px] border-chalk/60" style={{ top: `${levelAt(target) * 100}%` }} />
              </span>
              <span className={`display tnum mt-2 block text-[26px] ${low ? 'text-st-absent' : ''}`}>{s.overallPct ?? '–'}{s.overallPct !== null && <small className="text-[0.6em]">%</small>}</span>
              <span className="mt-0.5 block truncate px-1 text-[13px] font-medium text-muted group-hover:text-chalk">{p.id === highlightId ? <b className="font-semibold text-chalk">You</b> : shortName(p.name)}</span>
            </button>
          )
        })}
      </div>
      {openPlayer && (
        <Sheet label={openPlayer.name} onClose={() => setOpen(null)}>
          <PlayerCard player={openPlayer} data={data} self={openPlayer.id === highlightId} logLimit={6} />
        </Sheet>
      )}
    </>
  )
}
