import * as XLSX from 'xlsx'
import { playerStats } from './stats'

export function exportAttendance({ players, sessions, attendance }) {
  const wb = XLSX.utils.book_new()
  const ordered = [...sessions].sort((a, b) => a.date.localeCompare(b.date))

  const summary = players.map((p) => {
    const s = playerStats(p, sessions, attendance)
    return {
      Player: p.name,
      Jersey: p.jersey_number ?? '',
      Status: p.active ? 'Active' : 'Archived',
      'Past attended': s.prior.attended,
      'Past total': s.prior.total,
      'Practice %': s.practicePct ?? '',
      'Match %': s.matchPct ?? '',
      'Overall attended': s.overall.attended,
      'Overall total': s.overall.total,
      'Overall %': s.overallPct ?? '',
      Present: s.tally.present, Late: s.tally.late, Absent: s.tally.absent, Excused: s.tally.excused,
    }
  })
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(summary), 'Summary')

  const lookup = new Map(attendance.map((a) => [`${a.session_id}|${a.player_id}`, a.status]))
  const grid = players.map((p) => {
    const row = { Player: p.name }
    for (const s of ordered) row[`${s.date} ${s.type === 'match' ? 'M' : 'P'}`] = lookup.get(`${s.id}|${p.id}`) ?? ''
    return row
  })
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(grid), 'By session')

  XLSX.writeFile(wb, `attendance-${new Date().toISOString().slice(0, 10)}.xlsx`)
}
