// Open Food Facts first, then USDA FoodData Central (mostly US brands). Both are free.
// A product with a name but no energy is still returned (kcal ''), so only the label values need typing.
export function parseProduct(json) {
  const p = json?.product
  const name = p?.product_name || p?.product_name_en || p?.generic_name
  if (!name) return null
  const n = p.nutriments || {}
  const kj = n['energy-kj_100g'] ?? n.energy_100g
  let kcal = n['energy-kcal_100g'] ?? (kj != null ? Math.round(kj / 4.184) : '')
  if (kcal > 900) kcal = Math.round(kcal / 4.184) // pure fat is 900, so this was kilojoules typed in the kcal box
  return {
    name: [name, [p.brands].flat().join(',').split(',')[0].replace(/^\w\w:/, '')].filter(Boolean).join(' · '),
    kcal,
    p: Number(n.proteins_100g) || 0,
    serving: Number(p.serving_quantity) || 100,
    pack: Number(p.product_quantity) || '',
    tags: p.categories_tags?.join(' ') || '',
  }
}

export function parseUsda(json, code) {
  const bare = (c) => String(c).replace(/^0+/, '')
  const f = json?.foods?.find((x) => x.gtinUpc && bare(x.gtinUpc) === bare(code))
  if (!f) return null
  const value = (id) => f.foodNutrients?.find((x) => x.nutrientId === id)?.value
  return {
    name: [f.description, f.brandName || f.brandOwner].filter(Boolean).join(' · '),
    kcal: value(1008) ?? '',
    p: value(1003) ?? 0,
    serving: f.servingSizeUnit?.toLowerCase().startsWith('g') ? f.servingSize : 100,
    pack: '',
    tags: f.foodCategory || '',
  }
}

// GS1 check digit: a mistyped digit or a misread bar fails it, so the wrong product is never shown.
// shortcut: only 12 and 13 digit codes are checked; 8 digit EAN-8 and UPC-E use other rules.
export function validBarcode(code) {
  if (!/^\d{6,14}$/.test(code)) return false
  if (code.length < 12 || code.length > 13 || /^2/.test(code)) return true // in-store labels (2...) follow the shop's own rules
  const digits = [...code].map(Number)
  const check = digits.pop()
  const sum = digits.reverse().reduce((t, n, i) => t + n * (i % 2 ? 1 : 3), 0)
  return (10 - (sum % 10)) % 10 === check
}

// In-store labels (deli, meat, loose veg): EAN-13 starting with 2, where the later digits are the price or weight.
export const inStore = (code) => /^2\d{12}$/.test(code)
// shortcut: assumes the item number is in the first 7 digits; shops differ, so some may need saving twice
export const cacheKey = (code) => (inStore(code) ? code.slice(0, 7) : code)

async function get(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(8000) })
  if (res.status === 404) return null
  if (!res.ok) throw new Error(`Food database error ${res.status}`)
  return res.json()
}

// For a barcode nobody has entered: the same product may be listed under another pack size.
export async function search(words) {
  const q = encodeURIComponent(words)
  const fields = 'code,product_name,brands,nutriments,serving_quantity,categories_tags,product_quantity'
  // South African products first; that search is often busy, so fall back to the newer worldwide one
  const json = await get(`https://world.openfoodfacts.org/cgi/search.pl?search_terms=${q}&search_simple=1&action=process&json=1&page_size=20&tagtype_0=countries&tag_contains_0=contains&tag_0=south-africa&fields=${fields}`)
    .catch(() => get(`https://search.openfoodfacts.org/search?q=${q}&page_size=20&fields=${fields}`))
  return (json?.products || json?.hits || []).map((product) => ({ code: product.code, ...parseProduct({ product }) })).filter((p) => p.name && p.kcal !== '')
}

export async function lookup(code) {
  if (inStore(code)) return null // the same number means different things in different shops
  const c = encodeURIComponent(code)
  const off = parseProduct(await get(`https://world.openfoodfacts.org/api/v2/product/${c}.json?fields=product_name,product_name_en,generic_name,brands,nutriments,serving_quantity,categories_tags,product_quantity`))
  if (off && off.kcal !== '') return { ...off, source: 'Open Food Facts' }
  // shortcut: shared DEMO_KEY, about 10 lookups an hour; get a free api.data.gov key if that runs out
  const usda = await get(`https://api.nal.usda.gov/fdc/v1/foods/search?query=${c}&dataType=Branded&pageSize=5&api_key=DEMO_KEY`)
    .then((j) => parseUsda(j, code))
    .catch(() => null)
  return usda ? { ...usda, source: 'USDA FoodData Central' } : off && { ...off, source: 'Open Food Facts' }
}
