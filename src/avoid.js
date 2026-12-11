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

// The week of meals, swapping any meal with an excluded food for the allowed recipe closest in calories.
export function mealPlan(avoid = []) {
  const kcal = (items) => Object.entries(items).reduce((t, [id, g]) => t + (FOODS[id].kcal * g) / 100, 0)
  const pool = RECIPES.filter((r) => allowed(r.items, avoid))
  return PLAN.map((day, d) =>
    day.map((meal, i) => {
      if (allowed(meal[1], avoid)) return meal
      const near = [...pool].sort((a, b) => Math.abs(kcal(a.items) - kcal(meal[1])) - Math.abs(kcal(b.items) - kcal(meal[1]))).slice(0, 3)
      const r = near[(d + i) % near.length]
      return r ? [r.name, r.items] : null // nothing allowed: leave the slot empty
    }),
  )
}
