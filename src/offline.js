// The South African product list shipped with the app (see scripts/sa-products.mjs), so scanning works with no signal.
// Rows are [name, kcal, protein, serving, pack, tags].
const product = (row) => row && { source: 'the built-in South African list', name: row[0], kcal: row[1], p: row[2], serving: row[3], pack: row[4], tags: row[5] }

export const find = (list, code) => product(list[code] || list[code.padStart(13, '0')])

// Every word has to appear somewhere in the name.
export function searchList(list, words, limit = 20) {
  const wanted = words.toLowerCase().split(/\s+/).filter(Boolean)
  const found = []
  if (!wanted.length) return found
  for (const [code, row] of Object.entries(list)) {
    const name = row[0].toLowerCase()
    if (row[1] !== '' && wanted.every((w) => name.includes(w)) && found.push({ code, ...product(row) }) === limit) break
  }
  return found
}

let cache
export const saProducts = () =>
  (cache ??= fetch('sa-products.json')
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status))))
    .catch(() => {
      cache = undefined // try again next time
      return {}
    }))

// Barcodes start with the maker's company number, so listed products sharing the first 8+ digits are probably from the same maker.
// shortcut: company numbers vary in length, so a few matches can be a different maker; they are only suggestions.
export function sameMaker(list, code, limit = 4) {
  if (code.length !== 13) return []
  for (const n of [11, 10, 9, 8]) {
    const hits = Object.entries(list).filter(([c, row]) => c !== code && c.startsWith(code.slice(0, n)) && row[1] !== '').slice(0, limit)
    if (hits.length) return hits.map(([c, row]) => ({ code: c, ...product(row) }))
  }
  return []
}

const words = (name) => new Set(name.split(' · ')[0].toLowerCase().replace(/\b\d+([.,]\d+)?\s*(g|kg|ml|l|x)?\b/g, ' ').match(/[a-zà-ÿ]{3,}/g) || [])
const median = (xs) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)]

// Calories for a product listed without any, taken from products with a near-identical name. Never a label value.
// Returns null unless the matches agree with each other, so a wrong guess is rarer than no guess.
export function estimate(list, name, code) {
  const mine = words(name)
  if (mine.size < 2) return null // one word ("Original", "Mars") says too little
  const close = []
  for (const [c, row] of Object.entries(list)) {
    if (c === code || row[1] === '') continue
    const other = words(row[0])
    let shared = 0
    for (const w of mine) if (other.has(w)) shared++
    if (shared / (mine.size + other.size - shared) >= 0.6) close.push(row)
  }
  if (!close.length) return null
  const kcal = median(close.map((r) => r[1]))
  if (close.filter((r) => Math.abs(r[1] - kcal) <= kcal * 0.2 + 10).length < close.length * 0.7) return null
  return { kcal, p: median(close.map((r) => r[2])), count: close.length }
}
