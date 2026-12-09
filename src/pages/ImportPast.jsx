import PageSkeleton from '../components/Skeleton'
import { useState } from 'react'
import * as XLSX from 'xlsx'
import { supabase } from '../lib/supabase'
import { useTeamData } from '../lib/useTeamData'

const norm = (s) => String(s ?? '').trim().toLowerCase().replace(/\s+/g, ' ')

// Finds a column by any of several header names, e.g. "Attended" or "Sessions attended".
function pick(row, names) {
  const key = Object.keys(row).find((k) => names.some((n) => norm(k).includes(n)))
  return key === undefined ? undefined : row[key]
}

export default function ImportPast() {
  const data = useTeamData()
  const [rows, setRows] = useState(null)
  const [fileName, setFileName] = useState('')
  const [msg, setMsg] = useState(null)
  const [busy, setBusy] = useState(false)

  function downloadTemplate() {
    const sheet = XLSX.utils.json_to_sheet(
      (data.players.filter((p) => p.active).length ? data.players.filter((p) => p.active) : [{ name: 'Example Player' }])
        .map((p) => ({ Name: p.name, Attended: p.prior_attended ?? '', Total: p.prior_total ?? '' })),
    )
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, sheet, 'Past attendance')
    XLSX.writeFile(wb, 'past-attendance-template.xlsx')
  }

  async function onFile(e) {
    const file = e.target.files?.[0]
    if (!file) return
    setFileName(file.name); setMsg(null)
    const wb = XLSX.read(await file.arrayBuffer())
    const raw = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '' })
    const byName = new Map(data.players.map((p) => [norm(p.name), p]))
    setRows(raw
      .map((r) => {
        const name = String(pick(r, ['name', 'player']) ?? '').trim()
        let attended = pick(r, ['attend', 'present'])
        let total = pick(r, ['total', 'sessions', 'out of'])
        // Also accept a single "40/62" column.
        const combo = String(attended ?? '').match(/^\s*(\d+)\s*\/\s*(\d+)\s*$/)
        if (combo) { attended = combo[1]; total = combo[2] }
        attended = Number(attended); total = Number(total)
        const player = byName.get(norm(name))
        let problem = null
        if (!name) problem = 'No name'
        else if (!Number.isInteger(attended) || !Number.isInteger(total) || attended < 0 || total < 0) problem = 'Numbers missing or invalid'
        else if (attended > total) problem = 'Attended is more than total'
        return { name, attended, total, player, problem, create: !player }
      })
      .filter((r) => r.name || r.attended || r.total))
  }

  async function confirmImport() {
    setBusy(true)
    let done = 0, failed = []
    for (const r of rows) {
      if (r.problem || (!r.player && !r.create)) continue
      const res = r.player
        ? await supabase.from('players').update({ prior_attended: r.attended, prior_total: r.total }).eq('id', r.player.id)
        : await supabase.from('players').insert({ name: r.name, prior_attended: r.attended, prior_total: r.total })
      if (res.error) failed.push(`${r.name}: ${res.error.message}`); else done++
    }
    setBusy(false)
    setMsg({ err: failed.length > 0, text: `Updated ${done} player${done === 1 ? '' : 's'}.` + (failed.length ? ` Failed: ${failed.join('; ')}` : '') })
    setRows(null); setFileName('')
    data.reload()
  }

  const valid = rows?.filter((r) => !r.problem && (r.player || r.create)).length ?? 0
  if (data.loading) return <PageSkeleton />
  return (
    <div className="space-y-5">
      <div>
        <h1 className="display text-4xl tracking-wide">Past data</h1>
        <p className="text-sm text-muted">Upload each player's totals so far, e.g. 40 attended out of 62. They're added to everything you mark in this app.</p>
      </div>

      <ol className="card space-y-3 text-sm">
        <li><b>1.</b> Download the template. It already lists your players.{' '}
          <button className="btn-ghost ml-2" onClick={downloadTemplate}>Download template</button></li>
        <li><b>2.</b> Fill in <b>Attended</b> and <b>Total</b> for each player (or write <code>40/62</code> in the Attended column). Excel or CSV both work.</li>
        <li><b>3.</b> Upload it, check the preview, confirm.{' '}
          <label className="btn-primary ml-2 cursor-pointer">
            Upload file<input type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={onFile} onClick={(e) => { e.target.value = '' }} />
          </label>
          {fileName && <span className="ml-2 text-muted">{fileName}</span>}
        </li>
      </ol>

      {msg && <p className={msg.err ? 'text-st-absent' : 'text-st-present'}>{msg.text}</p>}

      {rows && (
        <div className="space-y-3">
          <div className="overflow-x-auto rounded-lg border border-line bg-panel">
            <table className="w-full text-sm">
              <thead className="bg-raised text-left text-sm text-muted">
                <tr><th className="px-3 py-2">Name</th><th className="px-3 py-2">Now</th><th className="px-3 py-2">New</th><th className="px-3 py-2">Result</th></tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={i} className={`border-t border-line ${r.problem ? 'bg-st-absent/10' : ''}`}>
                    <td className="px-3 py-2 font-medium">{r.name || 'No name'}</td>
                    <td className="px-3 py-2 text-muted">{r.player ? `${r.player.prior_attended}/${r.player.prior_total}` : 'Not on roster'}</td>
                    <td className="px-3 py-2">{r.problem ? '' : `${r.attended}/${r.total} (${r.total ? Math.round((r.attended / r.total) * 100) : 0}%)`}</td>
                    <td className="px-3 py-2">
                      {r.problem ? <span className="text-st-absent">{r.problem}, skipped</span>
                        : r.player ? <span className="text-st-present">Update</span>
                        : (
                          <label className="flex items-center gap-2 text-st-late">
                            <input type="checkbox" checked={r.create}
                              onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, create: e.target.checked } : x)))} />
                            Not on the roster. Add as a new player
                          </label>
                        )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex items-center gap-3">
            <button className="btn-primary" disabled={busy || !valid} onClick={confirmImport}>
              {busy ? 'Saving…' : `Confirm and save ${valid} player${valid === 1 ? '' : 's'}`}
            </button>
            <button className="btn-ghost" onClick={() => { setRows(null); setFileName('') }}>Cancel</button>
          </div>
          <p className="text-sm text-muted">This replaces each player's past totals (it doesn't add to them), so uploading the same file twice is safe.</p>
        </div>
      )}
    </div>
  )
}
