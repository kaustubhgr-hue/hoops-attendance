import PageSkeleton from '../components/Skeleton'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useTeamData } from '../lib/useTeamData'
import { fmtDate, turnoutBySession } from '../lib/stats'
import Calendar from '../components/Calendar'
import { PageTitle, Segmented } from '../components/ui'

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
      <PageTitle sub="Tap a day to see who came." aside={<Segmented label="View" value={view} onChange={setView} options={[['calendar', 'Calendar'], ['list', 'List']]} />}>Sessions</PageTitle>
      {view === 'calendar' ? <Calendar {...data} admin initialDate={params.get('date') ?? undefined} /> : (
        <div className="overflow-x-auto border-t border-line">
          <table className="w-full border-collapse text-[15px]">
            <thead>
              <tr className="border-b border-line text-left text-[13px] text-muted">
                <th className="px-2 py-2.5 font-semibold">Date</th><th className="px-2 py-2.5 font-semibold">Type</th>
                <th className="px-2 py-2.5 font-semibold">Present / Late / Absent / Excused</th><th className="px-2 py-2.5 font-semibold">Notes</th>
                <th className="px-2 py-2.5 text-right font-semibold">Turnout</th><th />
              </tr>
            </thead>
            <tbody>
              {data.sessions.map((s) => {
                const marks = data.attendance.filter((a) => a.session_id === s.id)
                const n = (st) => marks.filter((a) => a.status === st).length
                const t = turnout.get(s.id)
                return (
                  <tr key={s.id} className="border-b border-line">
                    <td className="whitespace-nowrap px-2 py-2.5">{fmtDate(s.date)}</td>
                    <td className={`px-2 py-2.5 capitalize ${s.type === 'match' ? 'font-semibold text-leather' : ''}`}>{s.type}</td>
                    <td className="tnum whitespace-nowrap px-2 py-2.5">{n('present')} / {n('late')} / {n('absent')} / {n('excused')}</td>
                    <td className="px-2 py-2.5 text-muted">{s.notes}</td>
                    <td className="display tnum px-2 py-2.5 text-right text-[22px]">{t?.pct ?? '–'}{t?.pct == null ? '' : '%'}</td>
                    <td className="whitespace-nowrap px-2 py-2.5 text-right">
                      <Link className="btn-ghost btn-sm mr-2" to={`/admin/mark?date=${s.date}&type=${s.type}`}>Edit</Link>
                      <button className="btn-danger btn-sm" onClick={() => remove(s)}>Delete</button>
                    </td>
                  </tr>
                )
              })}
              {!data.sessions.length && <tr><td colSpan={6} className="px-3 py-8 text-center text-muted">No sessions yet.</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
