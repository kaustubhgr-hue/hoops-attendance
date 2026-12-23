import PageSkeleton from '../components/Skeleton'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useTeamData } from '../lib/useTeamData'
import { fmtDate, STATUSES, STATUS_LABEL, turnoutBySession } from '../lib/stats'
import Calendar from '../components/Calendar'
import { PageTitle, Segmented, StatusTick } from '../components/ui'

export default function Sessions() {
  const data = useTeamData()
  const [params] = useSearchParams()
  const [view, setView] = useState('calendar')

  async function remove(s) {
    if (!confirm(`Delete the ${s.type} on ${fmtDate(s.date)} and all its attendance marks?`)) return
    const { error } = await supabase.from('sessions').delete().eq('id', s.id)
    if (error) alert(error.message)
    data.reload()
  }

  if (data.loading) return <PageSkeleton />
  const turnout = new Map(turnoutBySession(data.sessions, data.attendance).map((t) => [t.session.id, t]))
  return (
    <div>
      <PageTitle sub={view === 'calendar' ? 'Tap a day to see who came.' : 'Newest first.'} aside={<Segmented label="View" value={view} onChange={setView} options={[['calendar', 'Calendar'], ['list', 'List']]} />}>Sessions</PageTitle>
      {view === 'calendar' ? <Calendar {...data} admin initialDate={params.get('date') ?? undefined} /> : (
        <ul>
          {data.sessions.map((s) => {
            const marks = data.attendance.filter((a) => a.session_id === s.id)
            const n = (st) => marks.filter((a) => a.status === st).length
            const t = turnout.get(s.id)
            return (
              <li key={s.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-3 border-t border-line py-4 md:grid-cols-[minmax(0,1fr)_auto_84px_auto]">
                <div className="min-w-0">
                  <div className="font-semibold">{fmtDate(s.date)}</div>
                  <div className="flex items-center gap-2 text-[15px] text-muted">
                    <i className={`h-2.5 w-2.5 shrink-0 rounded-full ${s.type === 'match' ? 'bg-leather' : 'bg-jersey'}`} />
                    <span className="truncate"><span className="capitalize">{s.type}</span>{s.notes ? `, ${s.notes}` : ''}</span>
                  </div>
                </div>
                <div className="display tnum text-right text-[32px] md:order-2">{t?.pct ?? '–'}{t?.pct == null ? '' : <small className="text-[0.6em]">%</small>}</div>
                <div className="tnum flex gap-4 text-[15px] font-medium md:order-1">
                  {STATUSES.map((st) => (
                    <span key={st} className="flex items-center gap-1.5" title={STATUS_LABEL[st]}>
                      <StatusTick status={st} className="h-3.5 items-center" /><span className="sr-only">{STATUS_LABEL[st]}</span>{n(st)}
                    </span>
                  ))}
                </div>
                <div className="-mr-3.5 flex justify-end md:order-3 md:mr-0">
                  <Link className="btn-sm inline-flex items-center font-semibold hover:bg-raised" to={`/admin/mark?date=${s.date}&type=${s.type}`}>Edit</Link>
                  <button className="btn-danger btn-sm" onClick={() => remove(s)}>Delete</button>
                </div>
              </li>
            )
          })}
          {!data.sessions.length && <li className="py-8 text-muted">No sessions yet. Mark the first one and it shows up here.</li>}
        </ul>
      )}
    </div>
  )
}
