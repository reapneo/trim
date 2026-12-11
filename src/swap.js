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
  [/noodle|instant|pizza|\bpies?\b|ready.?meal/, 'lentils'],
  [/mayonnaise|dressing|sauce/, 'yoghurt'],
  [/cheese/, 'eggs'],
  [/\bmilks?\b/, 'milk'],
]

// A cheap staple that beats the product for weight loss (fewer calories, or much more protein per calorie).
export function swap({ name = '', tags = '', kcal, p = 0 }) {
  if (kcal === '' || kcal == null) return null
  const k = Number(kcal)
  const protein = Number(p) || 0
  if (k < 5 || protein / k >= 0.08) return null // already a good choice
  const rule = RULES.find(([re]) => re.test(`${name} ${tags}`.toLowerCase()))
  const pick = rule ? rule[1] : k >= 300 && protein < 10 ? 'apples' : null
  if (!pick) return null
  const alt = typeof pick === 'string' ? FOODS[pick] : pick
  const better = alt.kcal < 0.8 * k || (alt.kcal > 0 && alt.p / alt.kcal > 1.3 * (protein / k))
  return better ? { name: alt.name, kcal: alt.kcal, p: alt.p } : null
}
