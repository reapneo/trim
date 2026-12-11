// Kitchen stock: [{ id, food, name, grams }]. food is a key of FOODS or ''; grams null means "some, amount unknown".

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
    const have = pantry.filter((i) => use(i.food) === food)
    return !have.some((i) => i.grams == null) && have.reduce((t, i) => t + i.grams, 0) < items[food] * servings
  })

// Takes the cooked amounts out of stock and drops anything used up. Does not change the input.
export function cook(pantry, items, servings = 1) {
  const need = Object.fromEntries(Object.entries(items).map(([food, g]) => [food, g * servings]))
  return pantry.flatMap((i) => {
    const food = use(i.food)
    if (i.grams == null || !(need[food] > 0)) return [i]
    const used = Math.min(i.grams, need[food])
    need[food] -= used
    return i.grams - used >= 1 ? [{ ...i, grams: Math.round(i.grams - used) }] : []
  })
}
