import PageSkeleton from '../components/Skeleton'
import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { useTeamData } from '../lib/useTeamData'
import { JerseyTile, PageTitle, Segmented } from '../components/ui'

const blank = { name: '', jersey_number: '', position: '', email: '', prior_attended: 0, prior_total: 0 }

function clean(f) {
  return {
    name: f.name.trim(),
    jersey_number: f.jersey_number === '' || f.jersey_number == null ? null : Number(f.jersey_number),
    position: f.position?.trim() || null,
    email: f.email?.trim().toLowerCase() || null,
    prior_attended: Number(f.prior_attended) || 0,
    prior_total: Number(f.prior_total) || 0,
  }
}

function PlayerForm({ initial, onSave, onCancel, submitLabel }) {
  const [f, setF] = useState(initial)
  const [err, setErr] = useState(null)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  async function submit(e) {
    e.preventDefault()
    const c = clean(f)
    if (c.prior_attended > c.prior_total) return setErr('Past attended can’t be more than past total.')
    const error = await onSave(c)
    if (error) setErr(error.message.includes('duplicate') ? 'That email is already used by another player.' : error.message)
    else { setErr(null); if (!onCancel) setF(blank) }
  }
  return (
    <form onSubmit={submit} className="grid grid-cols-2 gap-3 sm:grid-cols-6">
      <div className="col-span-2"><label className="label">Name *</label><input className="input" required value={f.name} onChange={set('name')} /></div>
      <div><label className="label">Jersey #</label><input className="input" type="number" min={0} value={f.jersey_number ?? ''} onChange={set('jersey_number')} /></div>
      <div><label className="label">Position</label><input className="input" value={f.position ?? ''} placeholder="PG, SF…" onChange={set('position')} /></div>
      <div className="col-span-2"><label className="label">Login email</label><input className="input" type="email" value={f.email ?? ''} onChange={set('email')} /></div>
      <div><label className="label">Past attended</label><input className="input" type="number" min={0} value={f.prior_attended} onChange={set('prior_attended')} /></div>
      <div><label className="label">Past total</label><input className="input" type="number" min={0} value={f.prior_total} onChange={set('prior_total')} /></div>
      <div className="col-span-2 flex flex-wrap items-end gap-2 sm:col-span-4">
        <button className="btn-primary">{submitLabel}</button>
        {onCancel && <button type="button" className="btn-ghost" onClick={onCancel}>Cancel</button>}
        {err && <span className="text-sm text-st-absent">{err}</span>}
      </div>
    </form>
  )
}

export default function Players() {
  const data = useTeamData()
  const [editing, setEditing] = useState(null)
  const [showArchived, setShowArchived] = useState(false)

  async function add(c) {
    const { error } = await supabase.from('players').insert(c)
    if (!error) data.reload()
    return error
  }
  async function update(id, c) {
    const { error } = await supabase.from('players').update(c).eq('id', id)
    if (!error) { setEditing(null); data.reload() }
    return error
  }
  async function setActive(p, active) {
    if (!active && !confirm(`Remove ${p.name} from the team? Their attendance history is kept and you can restore them later.`)) return
    await supabase.from('players').update({ active }).eq('id', p.id)
    data.reload()
  }

  const list = data.players.filter((p) => p.active !== showArchived)
  if (data.loading) return <PageSkeleton />
  return (
    <div className="space-y-6">
      <PageTitle sub="Add players, fix their details, or take them off the roster.">Players</PageTitle>
      <div className="card">
        <h2 className="mb-3 text-xl font-semibold">Add a player</h2>
        <PlayerForm initial={blank} onSave={add} submitLabel="Add player" />
        <p className="mt-3 text-sm text-muted">
          The player creates their own account on the login page with this email. Past attended/total = sessions from earlier in the season (before this app).
        </p>
      </div>

      <Segmented value={showArchived ? 'removed' : 'active'} onChange={(v) => setShowArchived(v === 'removed')}
        options={[['active', `On roster (${data.players.filter((p) => p.active).length})`], ['removed', `Removed (${data.players.filter((p) => !p.active).length})`]]} />

      <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-panel">
        {list.map((p) => (
          <div key={p.id} className="px-4 py-3">
            {editing === p.id ? (
              <PlayerForm initial={p} onSave={(c) => update(p.id, c)} onCancel={() => setEditing(null)} submitLabel="Save" />
            ) : (
              <div className="flex flex-wrap items-center gap-3">
                <JerseyTile number={p.jersey_number} name={p.name} />
                <div className="min-w-0 flex-1">
                  <div className="font-semibold">{p.name}{p.position && <span className="ml-2 font-normal text-muted">{p.position}</span>}</div>
                  <div className="truncate text-sm text-muted">{p.email || 'No login email'}</div>
                  <div className="text-sm">
                    {p.user_id ? <span className="text-st-present">Signed up</span> : <span className="text-muted">Hasn’t signed up yet</span>}
                    {p.prior_total > 0 && <span className="text-muted">, earlier this season {p.prior_attended} of {p.prior_total}</span>}
                  </div>
                </div>
                <div className="flex w-full gap-2 sm:w-auto">
                  <button className="btn-ghost btn-sm" onClick={() => setEditing(p.id)}>Edit</button>
                  {p.active
                    ? <button className="btn-danger btn-sm" onClick={() => setActive(p, false)}>Remove</button>
                    : <button className="btn-ghost btn-sm" onClick={() => setActive(p, true)}>Restore</button>}
                </div>
              </div>
            )}
          </div>
        ))}
        {!list.length && <p className="px-4 py-8 text-center text-muted">{showArchived ? 'No removed players.' : 'No players yet.'}</p>}
      </div>
    </div>
  )
}
