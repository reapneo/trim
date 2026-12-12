// Rebuilds public/sa-products.json, the offline South African product list.
// Get https://static.openfoodfacts.org/data/en.openfoodfacts.org.products.csv.gz (about 1.6 GB), then:
//   node scripts/sa-products.mjs <path to that file>
// Data: Open Food Facts, Open Database License (https://opendatacommons.org/licenses/odbl/1-0/).
import { createReadStream, writeFileSync } from 'node:fs'
import { createGunzip } from 'node:zlib'
import { createInterface } from 'node:readline'
import { parseProduct } from '../src/lookup.js'

const NUTRIENTS = ['energy-kcal_100g', 'energy-kj_100g', 'energy_100g', 'proteins_100g', 'energy-kcal_serving', 'energy-kj_serving', 'energy_serving', 'proteins_serving']
const input = process.argv[2]
if (!input) throw new Error('Give the path to the downloaded .csv.gz export')

const out = {}
let columns
for await (const line of createInterface({ input: createReadStream(input).pipe(createGunzip()), crlfDelay: Infinity })) {
  const cells = line.split('\t') // the export is tab separated, without quoting
  if (!columns) {
    columns = cells
    for (const name of ['code', 'product_name', 'countries_tags', 'energy_100g', 'proteins_100g'])
      if (!columns.includes(name)) throw new Error(`The export has no ${name} column`)
    continue
  }
  // sold here (country tag), or a barcode issued by GS1 South Africa (600 and 601)
  const local = /^60[01]\d{10}\t/.test(line)
  if (!local && !line.includes('en:south-africa')) continue
  const row = Object.fromEntries(columns.map((c, i) => [c, cells[i] || undefined]))
  if (!(local || row.countries_tags?.split(',').includes('en:south-africa')) || !/^\d{6,14}$/.test(row.code)) continue
  const nutriments = Object.fromEntries(NUTRIENTS.filter((n) => row[n] !== undefined).map((n) => [n, Number(row[n])]))
  const p = parseProduct({ product: { ...row, categories_tags: row.categories_tags?.split(','), nutriments } })
  if (!p) continue
  // a name without calories is still worth keeping: only the label figures need typing then
  const kcal = p.kcal !== '' && p.kcal >= 0 && p.kcal <= 900 ? p.kcal : ''
  // the last few categories are the specific ones, enough for swaps and the don't-eat check
  const tags = p.tags.split(' ').slice(-3).map((t) => t.replace(/^\w\w:/, '')).join(' ')
  out[row.code] = [p.name, kcal, Math.round(Math.min(100, Math.max(0, p.p)) * 10) / 10, p.serving, p.pack, tags]
}
writeFileSync(new URL('../public/sa-products.json', import.meta.url), JSON.stringify(out))
console.log(`saved ${Object.keys(out).length} South African products`)
