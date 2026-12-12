import { FOODS } from './data.js'

const WATER = { name: 'Water or unsweetened tea', kcal: 0, p: 0 }

// First match wins, so the more specific rules come first. null = leave it alone.
const RULES = [
  [/peanut.?butter/, null],
  [/nutella|sweet.?spread|chocolate.?spread|hazelnut.?spread/, 'bananas'], // their tags also say dessert/breakfast
  [/chocolate.?milk|flavou?red.?milk|milkshake/, 'milk'],
  [/soda|\bcola|soft.?drink|energy.?drink|iced.?tea|cordial|fizzy|juice|nectar/, WATER],
  [/chips|crisps|salty.?snack|pretzel|cheese.?curls/, 'carrots'],
  [/ice.?cream|dessert|pudding|custard/, 'yoghurt'],
  [/cereal|muesli|granola/, 'oats'],
  [/chocolate|candy|candies|sweets|confection|biscuit|cookie|cake|pastr|doughnut|muffin|spread/, 'bananas'],
  [/yog/, 'yoghurt'],
  [/sausage|polony|salami|\bham\b|bacon|nugget|vienna|processed.?meat|burger/, 'chicken'],
  [/noodle|instant(?!.{0,3}oats)|pizza|\bpies?\b|ready.?meal/, 'lentils'],
  [/mayonnaise|dressing|sauce/, 'yoghurt'],
  [/cheese/, 'eggs'],
  [/\bmilks?\b/, 'milk'],
]

// Plain dry grains are all about 350 kcal per 100 g because they are weighed dry, so calories alone must not condemn them.
const PROCESSED = /cake(?! ?flour)|cracker|puff|crisp|chips|flake|biscuit|instant(?!.{0,3}oats)|flavou?r|sweet|sugar|choc|pudding|sauce|\bbar\b|noodle|ready|popped/
const WHOLEGRAIN = /brown.{0,12}rice|brown basmati|wild.rice|brown-rices|\boats\b|quinoa|pearl barley|bulg(h)?ur|sorghum|mabele/
const REFINED = /\brices?\b|\bpasta\b|spaghetti|macaroni|maize.?meal|mealie|\bflour\b|couscous|\bsamp\b/

// 'wholegrain', 'refined' or null (not a plain dry staple)
export function staple({ name = '', tags = '', kcal }) {
  const text = `${name} ${tags}`.toLowerCase()
  if (Number(kcal) < 250 || PROCESSED.test(text)) return null
  return WHOLEGRAIN.test(text) ? 'wholegrain' : REFINED.test(text) ? 'refined' : null
}

// Oils are all fat; the amount matters, not the bottle.
const isOil = (k, protein) => k >= 800 && protein < 1
// Ordinary milk and yoghurt (full cream included) are fine as they are.
const plainDairy = (text, k) => k <= 65 && /milk|yog/.test(text) && !/flavou?r|chocolate|sweet|drink/.test(text)

// A cheap staple that beats the product for weight loss (fewer calories, or much more protein per calorie).
export function swap({ name = '', tags = '', kcal, p = 0 }) {
  if (kcal === '' || kcal == null || staple({ name, tags, kcal })) return null
  const k = Number(kcal)
  const protein = Number(p) || 0
  if (k < 5 || protein / k >= 0.08 || isOil(k, protein)) return null // already a good choice
  if (plainDairy(`${name} ${tags}`.toLowerCase(), k)) return null
  const rule = RULES.find(([re]) => re.test(`${name} ${tags}`.toLowerCase()))
  const pick = rule ? rule[1] : k >= 300 && protein < 10 ? 'apples' : null
  if (!pick) return null
  const alt = typeof pick === 'string' ? FOODS[pick] : pick
  const better = alt.kcal < 0.8 * k || (alt.kcal > 0 && alt.p / alt.kcal > 1.3 * (protein / k))
  return better ? { name: alt.name, kcal: alt.kcal, p: alt.p } : null
}

// Healthy / okay / unhealthy from calories, protein and the junk-food rules above. null = not enough data.
export function rate(x) {
  if (x.kcal === '' || x.kcal == null) return null
  const k = Number(x.kcal)
  const protein = Number(x.p) || 0
  const grain = staple(x)
  if (grain) return grain === 'wholegrain' ? 'healthy' : 'okay'
  if (isOil(k, protein)) return 'okay'
  if (swap(x) || (k >= 350 && protein < 8)) return 'unhealthy'
  return protein / k >= 0.08 || k <= 60 ? 'healthy' : 'okay'
}

// A product from the built-in list in the same category (its most specific tag) with clearly fewer calories or more protein.
// shortcut: only the ~1,300 products that carry category tags can be matched this way, so the rest fall back to swap().
export function healthier(list, { code, tags = '', kcal, p = 0 }, skip = () => false) {
  const cat = tags.trim().split(/\s+/).pop()
  if (!cat || kcal === '' || kcal == null || staple({ tags, kcal })) return null
  const k = Number(kcal)
  const protein = Number(p) || 0
  const score = (kc, pr) => kc - 10 * pr
  let best = null
  for (const [c, [name, kc, pr, , , t]] of Object.entries(list)) {
    if (c === code || !t || t.split(' ').pop() !== cat || kc < 5 || kc > k * 1.05 || pr < protein * 0.9 || skip(name)) continue
    if (score(kc, pr) < score(k, protein) - 20 && (!best || score(kc, pr) < score(best.kcal, best.p))) best = { code: c, name, kcal: kc, p: pr }
  }
  return best
}
