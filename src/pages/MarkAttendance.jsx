import PageSkeleton from '../components/Skeleton'
import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useTeamData } from '../lib/useTeamData'
import { STATUSES, STATUS_LABEL } from '../lib/stats'
import { JERSEY_PATH, PageTitle, Segmented, StatusTick } from '../components/ui'

const today = () => new Date().toLocaleDateString('en-CA') // YYYY-MM-DD, local time
const NEXT = { present: 'late', late: 'absent', absent: 'excused', excused: 'present' }

// Jersey colours per status. Present is the team blue; the rest keep their status colours.
const JERSEY = {
  present: { fill: 'var(--color-jersey)', stroke: 'var(--color-jersey)', num: 'var(--color-on-jersey)' },
  late: { fill: 'var(--color-st-late)', stroke: 'var(--color-st-late)', num: 'var(--color-on-accent)' },
  absent: { fill: 'var(--color-st-absent)', stroke: 'var(--color-st-absent)', num: 'var(--color-on-accent)' },
  excused: { fill: 'none', stroke: 'var(--color-st-excused)', num: 'var(--color-st-excused)', dash: '5 4' },
}

function Jersey({ player, status, onTap }) {
  const j = JERSEY[status]
  const label = player.jersey_number ?? player.name.split(/\s+/).map((x) => x[0]).join('').slice(0, 2).toUpperCase()
  const [first, last] = player.name.split(/\s+/)
  return (
    <button type="button" onClick={onTap} aria-label={`${player.name}${player.jersey_number != null ? `, number ${player.jersey_number}` : ''}: ${STATUS_LABEL[status]}. Tap to change.`}
      className={`grid justify-items-center gap-1 rounded-[14px] border border-line px-1 pb-2.5 pt-3 text-center transition active:scale-95 ${status === 'absent' ? '' : 'bg-panel hover:bg-raised'}`}>
      <svg viewBox="0 0 64 72" aria-hidden className="h-16 w-[58px]">
        <path d={JERSEY_PATH} fill={j.fill} stroke={j.stroke} strokeWidth="2.5" strokeDasharray={j.dash} className="transition-[fill,stroke] duration-150" />
        <text x="32" y="52" textAnchor="middle" fill={j.num} fontFamily="var(--font-display)" fontWeight="800" fontSize={String(label).length > 1 ? 26 : 30}>{label}</text>
      </svg>
      <span className="max-w-full truncate text-sm font-semibold leading-tight">{first}{last ? ` ${last[0]}.` : ''}</span>
      <span className="text-xs font-semibold text-muted">{STATUS_LABEL[status]}{!player.active ? ', removed' : ''}</span>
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
    setMsg(null)
  }, [existing?.id, data.loading]) // eslint-disable-line react-hooks/exhaustive-deps

  const roster = useMemo(
    () => data.players.filter((p) => p.active || marks[p.id]),
    [data.players, marks],
  )
  const statusOf = (id) => marks[id] ?? 'present'
  const counts = STATUSES.map((s) => [s, roster.filter((p) => statusOf(p.id) === s).length])

  function cycle(id) {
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
      <PageTitle sub={existing ? 'This session is already marked. Saving replaces the marks.' : 'Everyone starts as present.'}>Mark attendance</PageTitle>
      <section className="grid gap-3.5 border-b border-line pb-5 md:grid-cols-[auto_auto_minmax(0,1fr)] md:items-end">
        <div className="grid gap-1.5">
          <label className="text-sm font-medium text-muted" htmlFor="date">Date</label>
          <input id="date" type="date" className="input" value={date} max={today()} onChange={(e) => setDate(e.target.value)} />
        </div>
        <div className="grid gap-1.5">
          <span className="text-sm font-medium text-muted">Session</span>
          <Segmented label="Session type" className="justify-self-start" value={type} onChange={setType} options={[['practice', 'Practice'], ['match', 'Match']]} />
        </div>
        <div className="grid gap-1.5">
          <label className="text-sm font-medium text-muted" htmlFor="notes">Notes</label>
          <input id="notes" className="input" value={notes} placeholder="Opponent, venue or drills" onChange={(e) => setNotes(e.target.value)} />
        </div>
      </section>

      <div className="mb-3.5 mt-[18px] flex flex-wrap items-center justify-between gap-2.5 text-[15px] text-muted">
        <span>Tap a jersey to change it: present, late, absent, excused.</span>
        <button className="btn-ghost btn-sm" onClick={() => setMarks(Object.fromEntries(roster.map((p) => [p.id, 'present'])))}>Reset to all present</button>
      </div>

      <div className="grid grid-cols-[repeat(auto-fill,minmax(96px,1fr))] gap-2.5">
        {roster.map((p) => <Jersey key={p.id} player={p} status={statusOf(p.id)} onTap={() => cycle(p.id)} />)}
      </div>
      {!roster.length && <p className="py-10 text-center text-muted">Add players on the Players tab first.</p>}
      <div aria-hidden className="h-24" />

      <div className="fixed inset-x-0 bottom-16 z-10 border-t border-line bg-court lg:bottom-0 lg:left-[236px]">
        <div className="mx-auto flex max-w-[1180px] items-center gap-x-4 gap-y-2 px-4 py-2.5 lg:px-10 lg:py-3">
          <div className="flex gap-3.5 text-sm text-muted">
            {counts.map(([st, n]) => (
              <span key={st} className="flex items-end gap-1.5">
                <span className="flex h-4"><StatusTick status={st} /></span>
                <b className="tnum text-lg leading-none text-chalk">{n}</b>
                <span className="sr-only sm:not-sr-only">{STATUS_LABEL[st].toLowerCase()}</span>
              </span>
            ))}
          </div>
          {msg && <span className={`hidden text-sm sm:inline ${msg.err ? 'text-st-absent' : 'text-st-present'}`}>{msg.text}</span>}
          <button className="btn-primary ml-auto shrink-0 px-3.5 sm:px-[18px]" onClick={save} disabled={saving || !roster.length}>
            {saving ? 'Saving' : existing ? 'Save changes' : 'Save attendance'}
          </button>
        </div>
        {msg && <p role="status" className={`px-4 pb-2 text-sm sm:hidden ${msg.err ? 'text-st-absent' : 'text-st-present'}`}>{msg.text}</p>}
      </div>
    </div>
  )
}
