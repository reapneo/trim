// Open Food Facts first, then USDA FoodData Central (mostly US brands). Both are free.
// A product with a name but no energy is still returned (kcal ''), so only the label values need typing.
export function parseProduct(json) {
  const p = json?.product
  const name = p?.product_name || p?.product_name_en || p?.generic_name
  if (!name) return null
  const n = p.nutriments || {}
  const kj = n['energy-kj_100g'] ?? n.energy_100g
  const kcal = n['energy-kcal_100g'] ?? (kj != null ? Math.round(kj / 4.184) : '')
  return {
    name: [name, p.brands?.split(',')[0]].filter(Boolean).join(' · '),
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

async function get(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(8000) })
  if (res.status === 404) return null
  if (!res.ok) throw new Error(`Food database error ${res.status}`)
  return res.json()
}

export async function lookup(code) {
  const c = encodeURIComponent(code)
  const off = parseProduct(await get(`https://world.openfoodfacts.org/api/v2/product/${c}.json?fields=product_name,product_name_en,generic_name,brands,nutriments,serving_quantity,categories_tags,product_quantity`))
  if (off && off.kcal !== '') return off
  // shortcut: shared DEMO_KEY, about 10 lookups an hour; get a free api.data.gov key if that runs out
  const usda = await get(`https://api.nal.usda.gov/fdc/v1/foods/search?query=${c}&dataType=Branded&pageSize=5&api_key=DEMO_KEY`)
    .then((j) => parseUsda(j, code))
    .catch(() => null)
  return usda || off
}
