// Open Food Facts: free product database, no key.
export function parseProduct(json) {
  const p = json?.product
  const kcal = Number(p?.nutriments?.['energy-kcal_100g'])
  if (!p?.product_name || !Number.isFinite(kcal)) return null
  return {
    name: [p.product_name, p.brands?.split(',')[0]].filter(Boolean).join(' · '),
    kcal,
    p: Number(p.nutriments.proteins_100g) || 0,
    serving: Number(p.serving_quantity) || 100,
    pack: Number(p.product_quantity) || '',
    tags: p.categories_tags?.join(' ') || '',
  }
}

export async function lookup(code) {
  const res = await fetch(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=product_name,brands,nutriments,serving_quantity,categories_tags,product_quantity`, { signal: AbortSignal.timeout(8000) })
  if (res.status === 404) return null
  if (!res.ok) throw new Error(`Food database error ${res.status}`)
  return parseProduct(await res.json())
}
