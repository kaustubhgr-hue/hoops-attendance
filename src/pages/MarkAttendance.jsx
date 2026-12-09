import PageSkeleton from '../components/Skeleton'
import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useTeamData } from '../lib/useTeamData'
import { STATUSES, STATUS_LABEL, STATUS_VAR } from '../lib/stats'
import { JerseyTile, PageTitle, Segmented } from '../components/ui'
import SwipeRow from '../components/SwipeRow'

const today = () => new Date().toLocaleDateString('en-CA') // YYYY-MM-DD, local time

export default function MarkAttendance() {
  const data = useTeamData()
  const [params] = useSearchParams()
  const [date, setDate] = useState(params.get('date') || today())
  const [type, setType] = useState(params.get('type') || 'practice')
  const [notes, setNotes] = useState('')
  const [marks, setMarks] = useState({})
  const [msg, setMsg] = useState(null)
  const [saving, setSaving] = useState(false)

  const existing = data.sessions.find((s) => s.date === date && s.type === type)

  // Load saved marks when switching to a session that already exists.
  useEffect(() => {
    if (data.loading) return
    const m = {}
    if (existing) for (const a of data.attendance) if (a.session_id === existing.id) m[a.player_id] = a.status
    setMarks(m)
    setNotes(existing?.notes ?? '')
    setMsg(null)
  }, [existing?.id, data.loading]) // eslint-disable-line react-hooks/exhaustive-deps

  const roster = useMemo(
    () => data.players.filter((p) => p.active || marks[p.id]),
    [data.players, marks],
  )
  const statusOf = (id) => marks[id] ?? 'present'
  const counts = STATUSES.map((s) => [s, roster.filter((p) => statusOf(p.id) === s).length])

  async function save() {
    setSaving(true); setMsg(null)
    const { data: sess, error } = await supabase.from('sessions')
      .upsert({ date, type, notes: notes || null }, { onConflict: 'date,type' })
      .select().single()
    if (error) { setMsg({ err: true, text: error.message }); setSaving(false); return }
    const rows = roster.map((p) => ({ session_id: sess.id, player_id: p.id, status: statusOf(p.id) }))
    const res = await supabase.from('attendance').upsert(rows)
    setMsg(res.error ? { err: true, text: res.error.message } : { err: false, text: 'Attendance saved' })
    setSaving(false)
    data.reload()
  }

  if (data.loading) return <PageSkeleton />
  return (
    <div className="pb-24">
      <PageTitle>Mark attendance</PageTitle>
      <section className="card grid gap-4 sm:grid-cols-[auto_auto_1fr]">
        <div>
          <label className="label" htmlFor="date">Date</label>
          <input id="date" type="date" className="input" value={date} max={today()} onChange={(e) => setDate(e.target.value)} />
        </div>
        <div>
          <span className="label">Session</span>
          <Segmented value={type} onChange={setType} options={[['practice', 'Practice'], ['match', 'Match']]} />
        </div>
        <div>
          <label className="label" htmlFor="notes">Notes</label>
          <input id="notes" className="input" value={notes} placeholder="Opponent, venue, drills" onChange={(e) => setNotes(e.target.value)} />
        </div>
        {existing && <p className="text-st-late sm:col-span-3">Already marked. Changes replace the saved marks.</p>}
      </section>

      <div className="my-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-muted">Everyone starts as present. Tap to change, or on a phone swipe right for present and left for absent.</p>
        <button className="btn-ghost min-h-9" onClick={() => setMarks(Object.fromEntries(roster.map((p) => [p.id, 'present'])))}>Reset to all present</button>
      </div>

      <ul className="divide-y divide-line rounded-lg border border-line bg-panel">
        {roster.map((p) => (
          <SwipeRow key={p.id} onSwipe={(st) => setMarks((m) => ({ ...m, [p.id]: st }))}>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3">
            <div className="flex min-w-44 flex-1 items-center gap-3">
              <JerseyTile number={p.jersey_number} name={p.name} size="sm" />
              <div className="min-w-0">
                <span className="font-semibold">{p.name}</span>
                {!p.active && <span className="ml-2 text-sm text-muted">removed</span>}
              </div>
            </div>
            <div className="grid w-full grid-cols-4 gap-1.5 sm:w-auto" role="radiogroup" aria-label={`${p.name} status`}>
              {STATUSES.map((st) => {
                const on = statusOf(p.id) === st
                return (
                  <button key={st} role="radio" aria-checked={on} onClick={() => setMarks({ ...marks, [p.id]: st })}
                    className={`min-h-11 rounded-md border px-2 text-sm font-semibold sm:px-3 ${on ? 'text-on-accent' : 'border-line text-muted hover:text-chalk'}`}
                    style={on ? { background: STATUS_VAR[st], borderColor: STATUS_VAR[st] } : undefined}>
                    {STATUS_LABEL[st]}
                  </button>
                )
              })}
            </div>
          </div>
          </SwipeRow>
        ))}
        {!roster.length && <li className="px-4 py-10 text-center text-muted">Add players on the Players tab first.</li>}
      </ul>

      <div className="fixed inset-x-0 bottom-16 z-10 border-t border-line bg-court lg:bottom-0">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3">
          <div className="flex gap-4 text-sm text-muted">
            {counts.map(([st, n]) => <span key={st}><span className="tnum font-semibold text-chalk">{n}</span> {STATUS_LABEL[st].toLowerCase()}</span>)}
          </div>
          {msg && <span className={msg.err ? 'text-st-absent' : 'text-st-present'}>{msg.text}</span>}
          <button className="btn-primary ml-auto" onClick={save} disabled={saving || !roster.length}>
            {saving ? 'Saving' : existing ? 'Save changes' : 'Save attendance'}
          </button>
        </div>
      </div>
    </div>
  )
}
