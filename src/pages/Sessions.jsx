import PageSkeleton from '../components/Skeleton'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useTeamData } from '../lib/useTeamData'
import { fmtDate } from '../lib/stats'
import { useState } from 'react'
import Calendar from '../components/Calendar'
import { PageTitle, Segmented } from '../components/ui'

export default function Sessions() {
  const data = useTeamData()
  const [view, setView] = useState('calendar')

  async function remove(s) {
    if (!confirm(`Delete the ${s.type} on ${fmtDate(s.date)} and all its attendance marks?`)) return
    const { error } = await supabase.from('sessions').delete().eq('id', s.id)
    if (error) alert(error.message)
    data.reload()
  }

  if (data.loading) return <PageSkeleton />
  return (
    <div className="space-y-4">
      <PageTitle aside={<Segmented value={view} onChange={setView} options={[['calendar', 'Calendar'], ['list', 'List']]} />}>Sessions</PageTitle>
      {view === 'calendar' ? <Calendar {...data} admin /> : (
      <div className="overflow-x-auto rounded-lg border border-line bg-panel">
        <table className="w-full text-sm">
          <thead className="bg-raised text-left text-sm text-muted">
            <tr><th className="px-3 py-2">Date</th><th className="px-3 py-2">Type</th><th className="px-3 py-2">Present / Late / Absent / Excused</th><th className="px-3 py-2">Notes</th><th /></tr>
          </thead>
          <tbody>
            {data.sessions.map((s) => {
              const marks = data.attendance.filter((a) => a.session_id === s.id)
              const n = (st) => marks.filter((a) => a.status === st).length
              return (
                <tr key={s.id} className="border-t border-line">
                  <td className="px-3 py-2 whitespace-nowrap">{fmtDate(s.date)}</td>
                  <td className="px-3 py-2 capitalize">{s.type}</td>
                  <td className="px-3 py-2">{n('present')} / {n('late')} / {n('absent')} / {n('excused')}</td>
                  <td className="px-3 py-2 text-muted">{s.notes}</td>
                  <td className="px-3 py-2 text-right whitespace-nowrap">
                    <Link className="btn-ghost mr-2" to={`/admin/mark?date=${s.date}&type=${s.type}`}>Edit</Link>
                    <button className="btn-danger" onClick={() => remove(s)}>Delete</button>
                  </td>
                </tr>
              )
            })}
            {!data.sessions.length && <tr><td colSpan={5} className="px-3 py-8 text-center text-muted">No sessions yet.</td></tr>}
          </tbody>
        </table>
      </div>
      )}
    </div>
  )
}
