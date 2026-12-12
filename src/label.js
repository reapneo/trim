// Reads energy and protein per 100 g from the text of a South African nutrition table.
// Tables usually list "per 100 g" first; if "per serving" is printed first, the second figure is the per-100 g one.
// text recognition often reads the unit "g" as "9": "(9)" for "(g)" and "6.49" for "6.4g"
const numbers = (line) => (line.replace(/\([^)]*\)/g, ' ').replace(/(\d[.,]\d)9\b/g, '$1').replace(/(\d),(\d)/g, '$1.$2').replace(/(?<![.,\d])(\d) (?=\d{3}\b)/g, '$1').match(/\d+(\.\d+)?/g) || []).map(Number)

export function parseLabel(text) {
  const lines = text.toLowerCase().split('\n')
  const all = lines.join(' ')
  const per100 = all.search(/per\s*100/)
  const serving = all.search(/per\s*(serving|portion)/)
  const col = serving >= 0 && per100 > serving ? 1 : 0

  const pick = (re, unit) => {
    const i = lines.findIndex((l) => re.test(l))
    if (i < 0) return null
    // the unit after the name, as in "Protein (g) 12", is not a figure; neither is "100" in "per 100 g"
    const found = numbers(lines[i].slice(lines[i].search(re)).replace(/per\s*100\s*(g|ml)?/g, ''))
    return found.length ? { n: found[col] ?? found[0], line: lines[i], unit } : null
  }

  // energy may be "1570 kJ", "375 kcal", or both on one or two lines
  const stated = (unit) => {
    const found = [...all.replace(/(\d),(\d)/g, '$1.$2').matchAll(new RegExp(`(\\d+(?:\\.\\d+)?)\\s*${unit}`, 'g'))].map((m) => Number(m[1]))
    return found[col] ?? found[0]
  }
  let kcal = stated('kcal')
  if (kcal == null) {
    const kj = stated('kj') ?? pick(/energy|energie/)?.n
    if (kj != null) kcal = kj / 4.184
  }
  const protein = pick(/prote[il]n/)?.n
  if (kcal == null || !(kcal >= 0 && kcal <= 900)) return null
  // protein has 4 kcal per gram, so more than the energy allows means a decimal comma was lost
  return { kcal: Math.round(kcal), p: protein >= 0 && protein <= 100 && protein * 4 <= kcal + 10 ? protein : null }
}
