import PageSkeleton from '../components/Skeleton'
import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { useTeamData } from '../lib/useTeamData'
import Icon from '../components/Icon'
import Jersey from '../components/Jersey'
import { PageTitle, Segmented, Sheet } from '../components/ui'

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

function Field({ label, className = '', ...props }) {
  return <label className={`block ${className}`}><span className="label">{label}</span><input className="input" {...props} /></label>
}

function PlayerForm({ initial, onSave, keepOpen = false, submitLabel, children }) {
  const [f, setF] = useState(initial)
  const [err, setErr] = useState(null)
  const [added, setAdded] = useState(null)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  async function submit(e) {
    e.preventDefault()
    const c = clean(f)
    setAdded(null)
    if (c.prior_attended > c.prior_total) return setErr('Past attended can’t be more than past total.')
    const error = await onSave(c)
    if (error) setErr(error.message.includes('duplicate') ? 'That email is already used by another player.' : error.message)
    else { setErr(null); if (keepOpen) { setF(blank); setAdded(c.name) } }
  }
  return (
    <form onSubmit={submit} className="grid grid-cols-2 gap-x-3 gap-y-4">
      <Field label="Name" className="col-span-2" required value={f.name} onChange={set('name')} />
      <Field label="Jersey number" type="number" min={0} inputMode="numeric" value={f.jersey_number ?? ''} onChange={set('jersey_number')} />
      <Field label="Position" value={f.position ?? ''} placeholder="PG, SF" onChange={set('position')} />
      <div className="col-span-2">
        <Field label="Login email" type="email" value={f.email ?? ''} onChange={set('email')} />
        <p className="mt-1.5 text-sm text-muted">They create their own account on the login page with this email.</p>
      </div>
      <Field label="Past attended" type="number" min={0} inputMode="numeric" value={f.prior_attended} onChange={set('prior_attended')} />
      <Field label="Past total" type="number" min={0} inputMode="numeric" value={f.prior_total} onChange={set('prior_total')} />
      <p className="col-span-2 -mt-2.5 text-sm text-muted">Sessions from earlier in the season, before this app.</p>
      {err && <p role="alert" className="col-span-2 text-st-absent">{err}</p>}
      {added && <p role="status" className="col-span-2 font-medium">{added} is on the roster. Add another, or close this.</p>}
      <button className="btn-primary col-span-2 mt-1 min-h-12">{submitLabel}</button>
      {children}
    </form>
  )
}

export default function Players() {
  const data = useTeamData()
  const [editing, setEditing] = useState(null) // a player id, or 'new'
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
    setEditing(null)
    data.reload()
  }

  const list = data.players.filter((p) => p.active !== showArchived)
  const edited = data.players.find((p) => p.id === editing)
  if (data.loading) return <PageSkeleton />
  return (
    <div>
      <PageTitle aside={<button className="btn-primary" onClick={() => setEditing('new')}><Icon name="plus" />Add player</button>}>Players</PageTitle>

      <Segmented label="Show" className="mb-4 w-full sm:w-auto" value={showArchived ? 'removed' : 'active'} onChange={(v) => setShowArchived(v === 'removed')}
        options={[['active', `On roster (${data.players.filter((p) => p.active).length})`], ['removed', `Removed (${data.players.filter((p) => !p.active).length})`]]} />

      <ul>
        {list.map((p) => (
          <li key={p.id} className="flex items-center gap-4 border-b border-line py-3.5">
            <Jersey player={p} className="h-auto w-11 shrink-0" />
            <div className="min-w-0 flex-1">
              <div className="truncate font-semibold">{p.name}{p.position && <span className="ml-2 font-normal text-muted">{p.position}</span>}</div>
              <div className="truncate text-[15px] text-muted">{p.email || 'No login email'}</div>
              <div className="text-[13px] text-muted">
                {p.user_id ? <span className="font-medium text-chalk">Signed up</span> : 'Not signed up yet'}
                {p.prior_total > 0 && `, earlier ${p.prior_attended} of ${p.prior_total}`}
              </div>
            </div>
            {p.active
              ? <button className="btn-ghost btn-sm" aria-label={`Edit ${p.name}`} onClick={() => setEditing(p.id)}>Edit</button>
              : <button className="btn-ghost btn-sm" aria-label={`Restore ${p.name}`} onClick={() => setActive(p, true)}>Restore</button>}
          </li>
        ))}
        {!list.length && <li className="py-10 text-center text-muted">{showArchived ? 'No removed players.' : 'No players yet. Add the first one.'}</li>}
      </ul>

      {editing === 'new' && (
        <Sheet label="Add a player" onClose={() => setEditing(null)}>
          <h2 className="mb-5 text-2xl font-semibold tracking-[-0.02em]">Add a player</h2>
          <PlayerForm initial={blank} onSave={add} keepOpen submitLabel="Add player" />
        </Sheet>
      )}
      {edited && (
        <Sheet label={`Edit ${edited.name}`} onClose={() => setEditing(null)}>
          <h2 className="mb-5 text-2xl font-semibold tracking-[-0.02em]">Edit {edited.name}</h2>
          <PlayerForm key={edited.id} initial={edited} onSave={(c) => update(edited.id, c)} submitLabel="Save changes">
            <button type="button" className="btn-danger col-span-2" onClick={() => setActive(edited, false)}>Remove from the team</button>
          </PlayerForm>
        </Sheet>
      )}
    </div>
  )
}
