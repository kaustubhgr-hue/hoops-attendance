// Plain YYYY-MM-DD helpers that stay in local time.
export const iso = (d) => d.toLocaleDateString('en-CA')
export const parse = (s) => new Date(s + 'T00:00:00')
export const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d) }

// Weeks run Monday to Sunday.
export const weekStart = (s) => { const d = parse(s); const off = (d.getDay() + 6) % 7; d.setDate(d.getDate() - off); return iso(d) }

export const fmtRange = (from, to) => {
  const a = parse(from), b = parse(to)
  const sameMonth = a.getMonth() === b.getMonth()
  const left = a.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })
  const right = b.toLocaleDateString(undefined, sameMonth ? { day: 'numeric' } : { day: 'numeric', month: 'short' })
  return `${left} – ${right} ${b.getFullYear()}`
}
export const localToday = () => iso(new Date())
