import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from './Icon'
import { StatusTick } from './ui'
import { STATUSES, STATUS_LABEL } from '../lib/stats'
import { iso, localToday, parse } from '../lib/dates'

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

// Month grid. Each day shows its sessions as a turnout bar; tap a day to see who came.
export default function Calendar({ players, sessions, attendance, admin = false, highlightId, initialDate }) {
  const start = initialDate ?? sessions[0]?.date ?? localToday()
  const [month, setMonth] = useState(start.slice(0, 7))
  const [picked, setPicked] = useState(start)

  const byDate = useMemo(() => {
    const m = new Map()
    for (const s of sessions) m.set(s.date, [...(m.get(s.date) ?? []), s])
    return m
  }, [sessions])

  const turnout = (s) => {
    const marks = attendance.filter((a) => a.session_id === s.id && a.status !== 'excused')
    return marks.length ? marks.filter((a) => a.status !== 'absent').length / marks.length : null
  }

  const first = parse(month + '-01')
  const lead = (first.getDay() + 6) % 7
  const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate()
  const cells = [...Array(lead).fill(null), ...Array.from({ length: days }, (_, i) => iso(new Date(first.getFullYear(), first.getMonth(), i + 1)))]
  const shift = (n) => setMonth(iso(new Date(first.getFullYear(), first.getMonth() + n, 1)).slice(0, 7))
  const today = localToday()
  const monthCount = sessions.filter((s) => s.date.startsWith(month)).length

  return (
    <div className="grid gap-6 min-[1080px]:grid-cols-[minmax(0,1fr)_340px]">
      <section className="min-w-0">
        <div className="mb-3.5 flex items-center gap-2">
          <h2 className="display mr-auto text-[34px]">{first.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</h2>
          <span className="mr-1.5 text-sm text-muted">{monthCount} session{monthCount === 1 ? '' : 's'}</span>
          <button className="btn-ghost btn-sm w-10 px-0" aria-label="Previous month" onClick={() => shift(-1)}><Icon name="left" /></button>
          <button className="btn-ghost btn-sm w-10 px-0" aria-label="Next month" onClick={() => shift(1)}><Icon name="right" /></button>
        </div>
        <div className="grid grid-cols-7 gap-1">
          {WEEKDAYS.map((d) => <div key={d} className="pb-1 text-center text-xs font-semibold text-muted">{d}</div>)}
          {cells.map((d, i) => {
            if (!d) return <span key={'x' + i} />
            const list = byDate.get(d) ?? []
            const on = d === picked
            return (
              <button key={d} onClick={() => setPicked(d)} aria-pressed={on}
                aria-label={`${parse(d).toLocaleDateString(undefined, { day: 'numeric', month: 'long' })}, ${list.length ? list.map((s) => s.type).join(' and ') : 'no session'}`}
                className={`flex aspect-square min-h-11 flex-col justify-between rounded-[10px] border p-1.5 text-left sm:aspect-[5/4] sm:p-2 ${
                  on ? 'border-chalk bg-raised' : list.length ? 'border-transparent bg-panel hover:border-line' : 'border-transparent hover:border-line'}`}>
                <span className={`tnum text-sm font-semibold ${d === today ? 'text-leather' : list.length ? 'text-chalk' : 'text-muted'}`}>{Number(d.slice(8))}</span>
                <span className="grid gap-[3px]">
                  {list.map((s) => (
                    <span key={s.id} className="relative block h-1.5 overflow-hidden rounded-full bg-line">
                      <span className={`absolute inset-y-0 left-0 rounded-full ${s.type === 'match' ? 'bg-leather' : 'bg-chalk'}`} style={{ width: `${(turnout(s) ?? 0) * 100}%` }} />
                    </span>
                  ))}
                </span>
              </button>
            )
          })}
        </div>
        <div className="mt-3 flex flex-wrap gap-x-[18px] gap-y-1.5 text-[13px] text-muted">
          <span className="flex items-center gap-[7px]"><i className="inline-block h-3 w-3 rounded-[3px] bg-chalk" />Practice</span>
          <span className="flex items-center gap-[7px]"><i className="inline-block h-3 w-3 rounded-[3px] bg-leather" />Match</span>
          <span>Bar length is turnout</span>
        </div>
      </section>

      <DayPanel date={picked} sessions={byDate.get(picked) ?? []} players={players} attendance={attendance} admin={admin} highlightId={highlightId} />
    </div>
  )
}

function DayPanel({ date, sessions, players, attendance, admin, highlightId }) {
  const name = (id) => players.find((p) => p.id === id)?.name ?? 'Removed player'
  const future = date > localToday()
  return (
    <section className="min-w-0 self-start rounded-2xl border border-line p-[18px]" aria-live="polite">
      <h3 className="text-lg font-semibold">{parse(date).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</h3>
      {!sessions.length && <p className="mt-1.5 text-muted">{future ? 'Nothing marked yet.' : 'No session this day.'}</p>}
      {sessions.map((s) => {
        const marks = attendance.filter((a) => a.session_id === s.id)
        const groups = STATUSES.map((st) => [st, marks.filter((a) => a.status === st).map((a) => a.player_id).sort((a, b) => name(a).localeCompare(name(b)))])
        const counted = marks.filter((a) => a.status !== 'excused')
        const came = counted.filter((a) => a.status !== 'absent').length
        return (
          <div key={s.id} className="mt-3.5 border-t border-line pt-3.5">
            <div className="flex items-center gap-2.5">
              <b className={`font-semibold capitalize ${s.type === 'match' ? 'text-leather' : ''}`}>{s.type}</b>
              <span className="text-muted">{came} of {counted.length} came</span>
              {admin && <Link className="btn-ghost btn-sm ml-auto" to={`/admin/mark?date=${s.date}&type=${s.type}`}>Edit</Link>}
            </div>
            {s.notes && <p className="text-sm text-muted">{s.notes}</p>}
            <dl>
              {groups.filter(([, ids]) => ids.length).map(([st, ids]) => (
                <div key={st} className="mt-3.5">
                  <dt className="flex items-end gap-2 text-[13px] font-semibold text-muted"><span className="flex h-3.5"><StatusTick status={st} /></span>{STATUS_LABEL[st]} <span className="tnum">{ids.length}</span></dt>
                  <dd className="mt-1.5 flex flex-wrap gap-1.5">
                    {ids.map((id) => (
                      <span key={id} className={`rounded-lg border px-2.5 py-0.5 text-sm ${id === highlightId ? 'border-chalk font-bold' : 'border-line'}`}>{name(id)}</span>
                    ))}
                  </dd>
                </div>
              ))}
              {!marks.length && <p className="mt-2 text-sm text-muted">No marks saved for this session.</p>}
            </dl>
          </div>
        )
      })}
      {admin && !sessions.length && !future && <Link className="btn-ghost mt-3.5 w-full" to={`/admin/mark?date=${date}`}>Mark this day</Link>}
    </section>
  )
}
