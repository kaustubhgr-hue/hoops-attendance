// PDF reports. jsPDF is loaded only when someone downloads, to keep the app light.
import { weekReport } from './reports'
import { playerStats, chrono, STATUS_LABEL } from './stats'
import { playerBadges, mostImproved } from './streaks'
import { fmtRange } from './dates'

const INK = [27, 24, 19], MUTED = [110, 102, 86], LINE = [219, 209, 188], ORANGE = [226, 96, 26]
const ST = { present: [11, 140, 111], late: [166, 122, 8], absent: [214, 52, 97], excused: [90, 94, 216] }
const TEAM = 'CHRIST BYC BASKETBALL'

async function load() {
  const [{ jsPDF }, { autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')])
  return { doc: new jsPDF({ unit: 'pt', format: 'a4' }), autoTable }
}

const dShort = (d) => new Date(d + 'T00:00:00').toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })
const pct = (v) => (v === null ? '–' : `${v}%`)

function header(doc, title, sub) {
  const w = doc.internal.pageSize.getWidth()
  doc.setFillColor(...ORANGE); doc.rect(0, 0, w, 6, 'F')
  doc.setFont('helvetica', 'bold'); doc.setFontSize(10); doc.setTextColor(...ORANGE)
  doc.text(TEAM, 40, 36, { charSpace: 1.2 })
  doc.setFontSize(22); doc.setTextColor(...INK); doc.text(title, 40, 64)
  doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.setTextColor(...MUTED); doc.text(sub, 40, 81)
  return 100
}

function figures(doc, y, items) {
  const w = doc.internal.pageSize.getWidth() - 80, col = w / items.length
  doc.setDrawColor(...LINE); doc.setLineWidth(0.6); doc.roundedRect(40, y, w, 58, 4, 4)
  items.forEach(([value, label, warn], i) => {
    const x = 40 + col * i + 14
    if (i) doc.line(40 + col * i, y + 10, 40 + col * i, y + 48)
    doc.setFont('helvetica', 'bold'); doc.setFontSize(20); doc.setTextColor(...(warn ? ST.absent : INK)); doc.text(String(value), x, y + 30)
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(...MUTED); doc.text(label, x, y + 45)
  })
  return y + 76
}

function heading(doc, y, text) {
  if (y > doc.internal.pageSize.getHeight() - 90) { doc.addPage(); y = 50 }
  doc.setFont('helvetica', 'bold'); doc.setFontSize(12); doc.setTextColor(...INK); doc.text(text, 40, y)
  return y + 8
}

const tableStyle = {
  theme: 'plain', margin: { left: 40, right: 40 },
  styles: { font: 'helvetica', fontSize: 9, textColor: INK, cellPadding: { top: 5, bottom: 5, left: 4, right: 4 }, lineColor: LINE },
  headStyles: { textColor: MUTED, fontStyle: 'bold', lineWidth: { bottom: 0.8 } },
  bodyStyles: { lineWidth: { bottom: 0.3 } },
}
// Header cells line up with their column (numbers right-aligned).
const alignHead = (from) => (c) => { if (c.section === 'head' && c.column.index >= from) c.cell.styles.halign = 'right' }

function footer(doc) {
  const n = doc.getNumberOfPages(), w = doc.internal.pageSize.getWidth(), h = doc.internal.pageSize.getHeight()
  const made = new Date().toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' })
  for (let i = 1; i <= n; i++) {
    doc.setPage(i); doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(...MUTED)
    doc.text(`Made ${made}. Present and late count as attended; excused is left out.`, 40, h - 24)
    doc.text(`${i} / ${n}`, w - 40, h - 24, { align: 'right' })
  }
}

// Coloured status letter in a cell.
const statusCell = (st) => (st ? { content: STATUS_LABEL[st][0], styles: { textColor: ST[st], fontStyle: 'bold', halign: 'center' } } : { content: '·', styles: { textColor: LINE, halign: 'center' } })

export async function weeklyPdf(data, from) {
  const r = weekReport(data, from)
  const { doc, autoTable } = await load()
  let y = header(doc, 'Weekly report', fmtRange(r.from, r.to))
  y = figures(doc, y, [
    [r.week.length, 'Sessions'],
    [pct(r.avg), 'Turnout'],
    [r.perfect.length, 'Made every session'],
    [r.missed.length, `Under ${data.threshold}% this week`, r.missed.length > 0],
  ])

  if (!r.week.length) {
    doc.setFontSize(11); doc.setTextColor(...MUTED); doc.text('No sessions were marked this week.', 40, y + 10); y += 30
  } else {
    y = heading(doc, y, 'Sessions')
    autoTable(doc, {
      ...tableStyle, startY: y,
      head: [['Day', 'Type', 'Notes', 'Came', 'Late', 'Absent', 'Excused', 'Turnout']],
      body: r.bySession.map((s) => [dShort(s.session.date), s.session.type === 'match' ? 'Match' : 'Practice', s.session.notes ?? '',
        `${s.came} of ${s.counted}`, s.late, s.absent, s.excused, pct(s.pct)]),
      columnStyles: { 3: { halign: 'right' }, 4: { halign: 'right' }, 5: { halign: 'right' }, 6: { halign: 'right' }, 7: { halign: 'right', fontStyle: 'bold' } },
      didParseCell: alignHead(3),
    })
    y = doc.lastAutoTable.finalY + 26

    y = heading(doc, y, 'Players')
    autoTable(doc, {
      ...tableStyle, startY: y,
      head: [['#', 'Player', ...r.week.map((s) => `${dShort(s.date).split(',')[0]}${s.type === 'match' ? ' M' : ''}`), 'Week', 'Season', 'Streak']],
      body: r.rows.map((x) => [x.player.jersey_number ?? '', x.player.name, ...x.statuses.map(statusCell),
        x.counted ? `${x.came}/${x.counted}` : '–',
        { content: pct(x.overallPct), styles: { fontStyle: 'bold', textColor: x.overallPct !== null && x.overallPct < data.threshold ? ST.absent : INK } },
        x.streak || '']),
      columnStyles: { 0: { textColor: MUTED, cellWidth: 22 } },
      didParseCell: (c) => { if (c.section === 'head' && c.column.index > 1) c.cell.styles.halign = 'center' },
    })
    y = doc.lastAutoTable.finalY + 10
    doc.setFontSize(8); doc.setTextColor(...MUTED); doc.text('P present, L late, A absent, E excused. M marks a match.', 40, y + 6)
    y += 30
  }

  if (r.below.length) {
    y = heading(doc, y, `Below the ${data.threshold}% season target`)
    autoTable(doc, {
      ...tableStyle, startY: y, head: [['Player', 'Season']],
      body: r.below.map((x) => [x.player.name, { content: pct(x.overallPct), styles: { textColor: ST.absent, fontStyle: 'bold' } }]),
      tableWidth: 240,
    })
  }

  footer(doc)
  doc.save(`weekly-report-${r.from}.pdf`)
}

export async function seasonPdf(data) {
  const { players, sessions, attendance, threshold } = data
  const active = players.filter((p) => p.active)
  const mi = mostImproved(active, sessions, attendance)
  const rows = active.map((p) => ({ p, s: playerStats(p, sessions, attendance), b: playerBadges(p, sessions, attendance, mi) }))
    .sort((a, b) => (b.s.overallPct ?? -1) - (a.s.overallPct ?? -1))
  const withPct = rows.filter((r) => r.s.overallPct !== null)
  const avg = withPct.length ? Math.round(withPct.reduce((n, r) => n + r.s.overallPct, 0) / withPct.length) : null
  const below = rows.filter((r) => r.s.overallPct !== null && r.s.overallPct < threshold)
  const list = chrono(sessions)

  const { doc, autoTable } = await load()
  const span = list.length ? fmtRange(list[0].date, list[list.length - 1].date) : 'No sessions marked yet'
  let y = header(doc, 'Season report', `${span}. Target ${threshold}%.`)
  y = figures(doc, y, [
    [pct(avg), 'Team average'], [active.length, 'Players'], [sessions.length, 'Sessions marked'],
    [below.length, `Below ${threshold}%`, below.length > 0],
  ])

  y = heading(doc, y, 'Players')
  autoTable(doc, {
    ...tableStyle, startY: y,
    head: [['#', 'Player', 'Earlier', 'Practice', 'Match', 'Overall', 'P', 'L', 'A', 'E', 'Best run', 'Badges']],
    body: rows.map(({ p, s, b }) => [p.jersey_number ?? '', p.name,
      s.prior.total ? `${s.prior.attended}/${s.prior.total}` : '–', pct(s.practicePct), pct(s.matchPct),
      { content: `${pct(s.overallPct)}  (${s.overall.attended}/${s.overall.total})`, styles: { fontStyle: 'bold', textColor: s.overallPct !== null && s.overallPct < threshold ? ST.absent : INK } },
      s.tally.present, s.tally.late, s.tally.absent, s.tally.excused, b.best || '', b.badges.map((x) => x.title).join(', ')]),
    columnStyles: { 0: { textColor: MUTED, cellWidth: 22 }, 11: { cellWidth: 110, textColor: MUTED } },
    styles: { ...tableStyle.styles, fontSize: 8.5 },
  })
  y = doc.lastAutoTable.finalY + 26

  y = heading(doc, y, 'Sessions')
  autoTable(doc, {
    ...tableStyle, startY: y,
    head: [['Date', 'Type', 'Notes', 'Present', 'Late', 'Absent', 'Excused', 'Turnout']],
    body: [...list].reverse().map((s) => {
      const m = attendance.filter((a) => a.session_id === s.id)
      const n = (st) => m.filter((a) => a.status === st).length
      const counted = m.length - n('excused'), came = n('present') + n('late')
      return [dShort(s.date), s.type === 'match' ? 'Match' : 'Practice', s.notes ?? '', n('present'), n('late'), n('absent'), n('excused'), counted ? pct(Math.round((came / counted) * 100)) : '–']
    }),
    columnStyles: { 3: { halign: 'right' }, 4: { halign: 'right' }, 5: { halign: 'right' }, 6: { halign: 'right' }, 7: { halign: 'right', fontStyle: 'bold' } },
    didParseCell: alignHead(3),
  })

  footer(doc)
  doc.save(`season-report-${new Date().toLocaleDateString('en-CA')}.pdf`)
}
