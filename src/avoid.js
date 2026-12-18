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
// how it is named in an ingredient list, where the weight needs to say dry or raw
export const ingredient = (food) => ({ rice: 'brown rice (dry)', lentils: 'lentils (dry)', beans: 'beans (dry)', oats: 'oats (dry)', chicken: 'chicken (raw, no bone)', bread: 'brown bread', oil: 'cooking oil' })[food] ?? label(food)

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

const NOUN = { pb: 'peanut butter', frozen: 'frozen vegetables', fullmilk: 'full cream milk', oil: 'oil', bananas: 'banana', apples: 'apple' }
const noun = (food) => NOUN[food] ?? food

export const amount = (food, g) =>
  g == null ? 'some' : food === 'eggs' ? `${Math.round((g / 55) * 10) / 10} egg${g === 55 ? '' : 's'}` : `${Math.round(g)} ${food === 'milk' || food === 'fullmilk' ? 'ml' : 'g'}`

const q = (food, g) => (food === 'eggs' ? amount(food, g) : `${amount(food, g)} ${noun(food)}`)
const list = (words) => (words.length > 1 ? `${words.slice(0, -1).join(', ')} and ${words.at(-1)}` : words[0])

// How each food is prepared, so a changed recipe gets instructions that fit what is really in it.
const PREP = {
  chicken: (a) => `Cut ${a} into pieces and cook about 15 minutes, turning, until no pink is left.`,
  tuna: (a) => `Drain ${a}.`,
  pilchards: (a) => `Warm ${a} through in a pan.`,
  eggs: (a) => `Boil ${a} for 9 minutes, cool in cold water and peel.`,
  lentils: (a) => `Rinse ${a} and simmer in plenty of water for 25 minutes until soft, then drain.`,
  beans: (a) => `Soak ${a} (dry weight) overnight, boil hard for 10 minutes, then simmer about 1 hour until soft.`,
  rice: (a) => `Boil ${a} for 25 to 30 minutes and drain.`,
  potatoes: (a) => `Cube ${a} and boil 15 minutes until tender.`,
  oats: (a) => `Simmer ${a} in water for 5 minutes, stirring.`,
  bread: (a) => `Toast ${a}.`,
}
const VEG = ['cabbage', 'carrots', 'spinach', 'onions', 'tomatoes', 'frozen']

export function stepsFor(items, servings = 1) {
  const all = Object.entries(items).map(([f, g]) => [f, g * servings])
  const steps = all.filter(([f]) => PREP[f]).map(([f, g]) => PREP[f](q(f, g)))
  const veg = all.filter(([f]) => VEG.includes(f))
  const oil = all.find(([f]) => f === 'oil')
  if (veg.length) steps.push(`Chop ${list(veg.map(([f, g]) => q(f, g)))} and cook ${oil ? `in ${q(...oil)}` : 'with a splash of water'} for 8 minutes.`)
  const cold = all.filter(([f]) => !PREP[f] && !VEG.includes(f) && f !== 'oil')
  if (cold.length) steps.push(`Add ${list(cold.map(([f, g]) => q(f, g)))}${cold.some(([f]) => f === 'bananas' || f === 'apples') ? ', sliced' : ''}.`)
  steps.push(steps.length > 1 ? 'Put everything together and serve.' : 'Serve.')
  return steps
}

const WATER_ML = { eggs: 500, potatoes: 500, rice: 250, lentils: 300, beans: 750, oats: 200 }

// The water that stepsFor() asks for.
export function extrasFor(items) {
  const ids = Object.keys(items)
  let ml = ids.reduce((t, f) => t + (WATER_ML[f] || 0), 0)
  if (ids.some((f) => VEG.includes(f)) && !items.oil) ml += 30
  return ml ? [[ml, 'ml', 'water']] : []
}

const FRACTION = { 0.25: '¼', 0.5: '½', 0.75: '¾' }
export function extraLine([qty, unit, name], servings = 1) {
  const n = qty * servings
  const whole = Math.floor(n)
  const text = FRACTION[n - whole] ? `${whole || ''}${FRACTION[n - whole]}` : `${n}`
  const units = n > 1 && (unit === 'clove' || unit === 'pinch') ? (unit === 'pinch' ? 'pinches' : 'cloves') : unit
  return `${text} ${units} ${name}`
}

export function nameFor(items) {
  const names = Object.keys(items).filter((f) => f !== 'oil').map(noun)
  const text = names.length > 1 ? `${names[0]} with ${list(names.slice(1))}` : names[0] || 'Meal'
  return text[0].toUpperCase() + text.slice(1)
}

// The recipe as this person eats it: excluded foods are gone from the name, the amounts and the steps.
export function dress(recipe, avoid = []) {
  const { items, swaps } = adapt(recipe.items, avoid)
  const changed = swaps.length > 0 || hits(`${recipe.name} ${recipe.steps.join(' ')}`, avoid).length > 0
  const extras = (changed ? extrasFor(items) : recipe.extras ?? []).filter(([, , name]) => !hits(name, avoid).length)
  return { ...recipe, id: recipe.name, items, extras, changed, name: changed ? nameFor(items) : recipe.name, steps: changed ? stepsFor(items) : recipe.steps }
}

// A one-ingredient dish with that ingredient gone is a different dish, so it is not adapted.
export const keeps = (items, avoid) => Object.keys(items).length > 1 || allowed(items, avoid)

// The week of meals with replacements. Excluded one-ingredient snacks become another meal of similar calories.
const kcal = (items) => Object.entries(items).reduce((t, [id, g]) => t + (FOODS[id].kcal * g) / 100, 0)

// Other allowed dishes with the calories closest to a meal, nearest first, as [name, items] like mealPlan().
export function alternatives(items, avoid = [], count = 5) {
  return RECIPES.filter((r) => keeps(r.items, avoid))
    .sort((a, b) => Math.abs(kcal(a.items) - kcal(items)) - Math.abs(kcal(b.items) - kcal(items)))
    .map((r) => { const a = adapt(r.items, avoid); return [a.swaps.length ? nameFor(a.items) : r.name, a.items] })
    .filter(([name], i, all) => all.findIndex((x) => x[0] === name) === i)
    .slice(0, count)
}

export function mealPlan(avoid = []) {
  const pool = RECIPES.filter((r) => keeps(r.items, avoid))
  return PLAN.map((day, d) =>
    day.map((meal, i) => {
      const dish = ([name, items]) => {
        const a = adapt(items, avoid)
        return [a.swaps.length ? nameFor(a.items) : name, a.items]
      }
      if (keeps(meal[1], avoid)) return dish(meal)
      const near = [...pool].sort((a, b) => Math.abs(kcal(a.items) - kcal(meal[1])) - Math.abs(kcal(b.items) - kcal(meal[1]))).slice(0, 3)
      const r = near[(d + i) % near.length]
      return r ? dish([r.name, r.items]) : null // nothing allowed: leave the slot empty
    }),
  )
}
