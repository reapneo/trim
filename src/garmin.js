// Garmin has no public API a web app can use, so this reads the CSV that Garmin Connect (web) exports from the Activities page.
// shortcut: only ISO dates (2026-12-05 ...) are read, which is what Garmin's export uses; other formats are skipped.
function rows(text) {
  const out = []
  let row = [], cell = '', quoted = false
  for (const ch of text.replace(/^\uFEFF/, '')) {
    if (quoted) { if (ch === '"') quoted = false; else cell += ch }
    else if (ch === '"') quoted = true
    else if (ch === ',') { row.push(cell); cell = '' }
    else if (ch === '\n') { row.push(cell.replace(/\r$/, '')); out.push(row); row = []; cell = '' }
    else cell += ch
  }
  if (cell || row.length) out.push([...row, cell.replace(/\r$/, '')])
  return out
}

// Returns calories burned per day, e.g. { '2026-12-05': 420 }.
export function parseGarmin(text) {
  const [head, ...body] = rows(text)
  const date = head?.findIndex((h) => /^date/i.test(h.trim())) ?? -1
  const cal = head?.findIndex((h) => /^calories/i.test(h.trim())) ?? -1
  if (date < 0 || cal < 0) return null
  const days = {}
  for (const r of body) {
    const d = (r[date] || '').slice(0, 10)
    const k = Number((r[cal] || '').replace(/,/g, ''))
    if (/^\d{4}-\d{2}-\d{2}$/.test(d) && k > 0) days[d] = (days[d] || 0) + k
  }
  return days
}
