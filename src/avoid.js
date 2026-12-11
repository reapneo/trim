// "Foods I don't eat": data.avoid holds group names from GROUPS and words the user typed.
import { FOODS, PLAN } from './data.js'
import { RECIPES } from './recipes.js'

export const GROUPS = {
  Meat: /chicken|\bbeef|\bpork|\blamb|mutton|\bham\b|bacon|gammon|sausage|polony|salami|vienna|\bmeats?\b/,
  Pork: /\bpork|\bham\b|bacon|gammon/,
  Fish: /\bfish|tuna|pilchard|sardine|salmon|\bhake|seafood|prawn|shrimp/,
  Eggs: /\beggs?\b|mayonnaise/,
  Dairy: /\bmilk|yogh?urt|cheese|(?<!peanut )butter|cream|dair|amasi|whey/,
  'Peanuts and nuts': /\bnuts?\b|peanut|hazelnut|walnut|almond|cashew|pecan|pistachio|nutella/,
  Gluten: /wheat|bread|pasta|noodle|gluten|barley|\brye\b|biscuit|\bcake|\boats?\b/,
}

const pattern = (entry) => {
  if (Object.hasOwn(GROUPS, entry)) return GROUPS[entry]
  const stem = entry.toLowerCase().trim().replace(/(?<=o)es$|s$/, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp(`\\b${stem}(e?s)?\\b`)
}

// Which of the user's entries this text runs into.
export const hits = (text, avoid = []) => avoid.filter((a) => pattern(a).test(text.toLowerCase()))

export const allowed = (items, avoid = []) => Object.keys(items).every((id) => !hits(FOODS[id].name, avoid).length)

export const label = (food) => ({ pb: 'peanut butter', frozen: 'frozen veg', fullmilk: 'full cream milk' })[food] ?? food

// What a recipe's "I don't eat" picker offers: each ingredient, then any whole group they fall in.
export const choices = (items) => [
  ...Object.keys(items).map((id) => [id === 'frozen' ? FOODS[id].name.toLowerCase() : label(id), label(id)]),
  ...Object.keys(GROUPS).filter((g) => Object.keys(items).some((id) => hits(FOODS[id].name, [g]).length)).map((g) => [g, `${g} (the whole group)`]),
]

// Stand-ins in order of preference; the first one the user does eat is used.
const SUBS = {
  chicken: ['tuna', 'pilchards', 'eggs', 'lentils', 'beans'],
  pilchards: ['tuna', 'chicken', 'eggs', 'lentils', 'beans'],
  tuna: ['pilchards', 'chicken', 'eggs', 'beans', 'lentils'],
  eggs: ['chicken', 'tuna', 'beans', 'lentils', 'yoghurt'],
  lentils: ['beans', 'chicken', 'tuna', 'eggs'],
  beans: ['lentils', 'chicken', 'tuna', 'eggs'],
  yoghurt: ['milk', 'eggs', 'bananas', 'apples'],
  milk: ['yoghurt'],
  fullmilk: ['milk', 'yoghurt'],
  oats: ['bananas', 'potatoes', 'rice'],
  rice: ['potatoes', 'lentils'],
  bread: ['potatoes', 'rice', 'bananas'],
  potatoes: ['rice', 'bread'],
  pb: ['bananas', 'apples'],
  cabbage: ['carrots', 'spinach', 'frozen'],
  carrots: ['cabbage', 'frozen', 'tomatoes'],
  spinach: ['cabbage', 'frozen'],
  onions: ['carrots', 'cabbage'],
  tomatoes: ['carrots', 'spinach'],
  frozen: ['carrots', 'cabbage', 'spinach'],
  bananas: ['apples'],
  apples: ['bananas'],
}
const PROTEIN = ['chicken', 'pilchards', 'tuna', 'eggs', 'lentils', 'beans', 'yoghurt']

export const replacement = (id, avoid = []) => SUBS[id]?.find((to) => !hits(FOODS[to].name, avoid).length) ?? null

// A dish with excluded ingredients swapped out: protein foods match on protein, the rest on calories.
export function adapt(items, avoid = []) {
  const out = {}
  const swaps = []
  for (const [id, g] of Object.entries(items)) {
    let to = id
    let grams = g
    if (hits(FOODS[id].name, avoid).length) {
      to = replacement(id, avoid)
      swaps.push([id, to])
      if (!to) continue
      const [key, cap] = PROTEIN.includes(id) ? ['p', 2.5] : ['kcal', 5]
      grams = Math.round(Math.min(g * cap, (g * FOODS[id][key]) / FOODS[to][key]) / 5) * 5
    }
    out[to] = (out[to] || 0) + grams
  }
  return { items: out, swaps }
}

export const describe = (swaps) => swaps.map(([from, to]) => (to ? `${label(to)} instead of ${label(from)}` : `no ${label(from)}`)).join(', ')

// A one-ingredient dish with that ingredient gone is a different dish, so it is not adapted.
export const keeps = (items, avoid) => Object.keys(items).length > 1 || allowed(items, avoid)

// The week of meals with replacements. Excluded one-ingredient snacks become another meal of similar calories.
export function mealPlan(avoid = []) {
  const kcal = (items) => Object.entries(items).reduce((t, [id, g]) => t + (FOODS[id].kcal * g) / 100, 0)
  const pool = RECIPES.filter((r) => keeps(r.items, avoid))
  return PLAN.map((day, d) =>
    day.map((meal, i) => {
      const dish = ([name, items]) => {
        const a = adapt(items, avoid)
        return [a.swaps.length ? `${name} (${describe(a.swaps)})` : name, a.items]
      }
      if (keeps(meal[1], avoid)) return dish(meal)
      const near = [...pool].sort((a, b) => Math.abs(kcal(a.items) - kcal(meal[1])) - Math.abs(kcal(b.items) - kcal(meal[1]))).slice(0, 3)
      const r = near[(d + i) % near.length]
      return r ? dish([r.name, r.items]) : null // nothing allowed: leave the slot empty
    }),
  )
}
