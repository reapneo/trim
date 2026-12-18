// Kitchen stock: [{ id, food, name, grams }]. food is a key of FOODS or ''; grams null means "some, amount unknown".

import { FOODS } from './data.js'
const FOOD_IDS = new Set(Object.keys(FOODS))

// Checked in order. The first rule rejects foods that only mention an ingredient ("apple juice", "milk chocolate").
const MATCH = [
  ['', /chocolate|juice|crisps|chips|biscuit|cookie|sweets|soda|nutella|ice.?cream|cake/],
  ['pb', /peanut.?butter/],
  ['pilchards', /pilchard|sardine/],
  ['tuna', /\btuna/],
  ['chicken', /chicken(?!.*(soup|stock|polony|nugget|vienna|spice))/],
  ['eggs', /\beggs?\b/],
  ['lentils', /lentil/],
  ['beans', /\bbeans?\b/],
  ['yoghurt', /yogh?urt|\bamasi\b/],
  ['fullmilk', /(full.?cream|whole).*\bmilk\b|\bmilk\b.*(full.?cream|whole)/],
  ['milk', /\bmilk\b/],
  ['oats', /\boats?\b|oatmeal/],
  ['rice', /\brice\b/],
  ['bread', /\bbread\b/],
  ['oil', /\boil\b/],
  ['frozen', /(mixed|frozen).*veg/],
  ['potatoes', /potato/],
  ['cabbage', /cabbage/],
  ['carrots', /carrot/],
  ['spinach', /spinach/],
  ['onions', /onion/],
  ['tomatoes', /tomato(?!.*(sauce|ketchup|soup))/],
  ['bananas', /banana/],
  ['apples', /\bapples?\b/],
]

export const guessFood = (name) => MATCH.find(([, re]) => re.test(name.toLowerCase()))?.[0] ?? ''

// recipes ask for low-fat milk, but full cream in the kitchen does the job
const use = (food) => (food === 'fullmilk' ? 'milk' : food)

// Ingredients (per serving) that the kitchen cannot cover.
export const missing = (pantry, items, servings = 1) =>
  Object.keys(items).filter((food) => {
    const have = pantry.filter((i) => use(i.food) === use(food))
    return !have.some((i) => i.grams == null) && have.reduce((t, i) => t + i.grams, 0) < items[food] * servings
  })

// Takes the cooked amounts out of stock and drops anything used up. Does not change the input.
export function cook(pantry, items, servings = 1) {
  const need = {}
  for (const [food, g] of Object.entries(items)) need[use(food)] = (need[use(food)] || 0) + g * servings
  return pantry.flatMap((i) => {
    const food = use(i.food)
    if (i.grams == null || !(need[food] > 0)) return [i]
    const used = Math.min(i.grams, need[food])
    need[food] -= used
    return i.grams - used >= 1 ? [{ ...i, grams: Math.round(i.grams - used) }] : []
  })
}

// Shopping-list ids to tick when something comes home: the plan food itself and any own item that means the same.
export function tickFor(food, name, extra = []) {
  const ids = food ? [...new Set([food, use(food)])] : []
  const same = (x) => x.name.toLowerCase() === name.toLowerCase() || (!!food && use(guessFood(x.name)) === use(food))
  return [...ids, ...extra.filter(same).map((x) => x.id)]
}

// Foods that were in the kitchen before and are now finished, so they go back on the list.
export function ranOut(before, after) {
  const left = new Set(after.map((i) => use(i.food)))
  return [...new Set(before.map((i) => use(i.food)).filter((f) => f && !left.has(f)))].flatMap((f) => (f === 'milk' ? ['milk', 'fullmilk'] : [f]))
}

// State changes for eating a dish: stock goes down and finished foods are unticked.
export function eatFromKitchen(data, items, servings = 1) {
  const pantry = cook(data.pantry, items, servings)
  const gone = ranOut(data.pantry, pantry)
  return { pantry, ticked: Object.fromEntries(Object.entries(data.ticked).filter(([id]) => !gone.includes(id))) }
}

// Rough cost of what is still to buy: the last price paid for each item, one pack each. Items never bought have no price.
export function listCost(items, bought) {
  let total = 0
  const unpriced = []
  for (const i of items) {
    const last = bought.find((b) => b.price > 0 && (b.name.toLowerCase() === i.name.toLowerCase() || (FOOD_IDS.has(i.id) && use(guessFood(b.name)) === use(i.id))))
    if (last) total += last.price
    else unpriced.push(i.name)
  }
  return { total, unpriced }
}
