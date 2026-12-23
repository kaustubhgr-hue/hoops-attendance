import PageSkeleton from '../components/Skeleton'
import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useTeamData } from '../lib/useTeamData'
import { STATUSES, STATUS_LABEL } from '../lib/stats'
import Icon from '../components/Icon'
import Jersey from '../components/Jersey'
import { PageTitle, Segmented, StatusTick } from '../components/ui'
import { shortName } from '../components/Squad'

const today = () => new Date().toLocaleDateString('en-CA') // YYYY-MM-DD, local time
const NEXT = { present: 'late', late: 'absent', absent: 'excused', excused: 'present' }

function MarkJersey({ player, status, onTap }) {
  return (
    <button type="button" onClick={onTap} aria-label={`${player.name}${player.jersey_number != null ? `, number ${player.jersey_number}` : ''}: ${STATUS_LABEL[status]}. Tap to change.`}
      className="group min-w-0 touch-manipulation select-none rounded-2xl pb-1 text-center">
      <Jersey player={player} status={status} className="mx-auto h-auto w-[72px] transition-transform duration-150 group-hover:-translate-y-0.5 group-active:scale-90 sm:w-20" />
      <span className="mt-2 block truncate px-1 text-sm font-semibold">{shortName(player.name)}</span>
      <span className={`block text-[13px] ${status === 'present' ? 'text-muted' : 'font-semibold'}`}>{STATUS_LABEL[status]}{!player.active ? ', removed' : ''}</span>
    </button>
  )
}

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
  }, [existing?.id, data.loading]) // eslint-disable-line react-hooks/exhaustive-deps

  const roster = useMemo(
    () => data.players.filter((p) => p.active || marks[p.id]),
    [data.players, marks],
  )
  const statusOf = (id) => marks[id] ?? 'present'
  const counts = STATUSES.map((s) => [s, roster.filter((p) => statusOf(p.id) === s).length])

  function cycle(id) {
    setMsg(null)
    setMarks((m) => ({ ...m, [id]: NEXT[m[id] ?? 'present'] }))
    if (navigator.vibrate) navigator.vibrate(8)
  }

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
    <div>
      <PageTitle sub={existing ? 'Already marked. Saving replaces the marks.' : 'Everyone starts as present.'}>Mark attendance</PageTitle>
      <section className="grid gap-3 md:grid-cols-[200px_auto_minmax(0,1fr)]">
        <div className="grid gap-3 min-[370px]:grid-cols-[minmax(0,1fr)_auto] md:contents">
          <input aria-label="Date" type="date" className="input" value={date} max={today()} onChange={(e) => { setDate(e.target.value); setMsg(null) }} />
          <Segmented label="Session type" value={type} onChange={(v) => { setType(v); setMsg(null) }} options={[['practice', 'Practice'], ['match', 'Match']]} />
        </div>
        <input aria-label="Notes" className="input" value={notes} placeholder="Notes: opponent, venue or drills" onChange={(e) => setNotes(e.target.value)} />
      </section>

      <div className="mb-6 mt-6 flex items-center justify-between gap-4">
        <p className="text-[15px] leading-snug text-muted">Tap a jersey: late, absent, excused, then back to present.</p>
        <button className="btn-ghost btn-sm shrink-0" onClick={() => setMarks(Object.fromEntries(roster.map((p) => [p.id, 'present'])))}>All present</button>
      </div>

      <div className="grid grid-cols-4 gap-y-6 sm:grid-cols-5 md:grid-cols-6 xl:grid-cols-8">
        {roster.map((p) => <MarkJersey key={p.id} player={p} status={statusOf(p.id)} onTap={() => cycle(p.id)} />)}
      </div>
      {!roster.length && <p className="py-10 text-center text-muted">Add players on the Players tab first.</p>}
      <div aria-hidden className="h-20" />

      <div className="pointer-events-none fixed inset-x-0 bottom-[calc(68px+env(safe-area-inset-bottom))] z-10 px-3 pb-3 lg:bottom-0 lg:left-[232px] lg:pb-6">
        <div className="pointer-events-auto mx-auto max-w-2xl rounded-[20px] bg-raised p-2 pl-4 shadow-[0_8px_30px_rgba(0,0,0,.45)]">
          {msg && <p role="status" className="flex items-center gap-2 pb-1.5 pt-1.5 text-sm font-semibold">
            <span className={msg.err ? 'text-st-absent' : 'text-st-present'}><Icon name={msg.err ? 'x' : 'check'} className="h-[18px] w-[18px]" /></span>{msg.text}</p>}
          <div className="flex items-center justify-between gap-3">
            <div className="flex gap-3.5 text-sm text-muted sm:gap-5">
              {counts.map(([st, n]) => (
                <span key={st} className="flex items-center gap-1.5">
                  <StatusTick status={st} className="h-4 items-center" />
                  <b className="tnum text-base font-semibold text-chalk">{n}</b>
                  <span className="sr-only sm:not-sr-only">{STATUS_LABEL[st].toLowerCase()}</span>
                </span>
              ))}
            </div>
            <button className="btn-primary min-h-12 shrink-0" onClick={save} disabled={saving || !roster.length}>
              {saving ? 'Saving' : existing ? 'Save changes' : 'Save'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
