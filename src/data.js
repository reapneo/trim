// kcal and protein per 100 g, as bought (raw / dry). Typical values, rounded.
export const FOODS = {
  eggs: { name: 'Eggs', kcal: 143, p: 12.6, aisle: 'Protein', unit: ['egg', 55] },
  chicken: { name: 'Chicken thighs/drumsticks (no skin, no bone weight)', kcal: 120, p: 20, aisle: 'Protein' },
  pilchards: { name: 'Canned pilchards or sardines', kcal: 130, p: 18, aisle: 'Protein' },
  tuna: { name: 'Canned tuna in water', kcal: 110, p: 25, aisle: 'Protein' },
  lentils: { name: 'Dried lentils', kcal: 352, p: 25, aisle: 'Protein' },
  beans: { name: 'Dried beans', kcal: 333, p: 23, aisle: 'Protein' },
  yoghurt: { name: 'Plain low-fat yoghurt', kcal: 63, p: 5.3, aisle: 'Dairy' },
  milk: { name: 'Low-fat milk', kcal: 47, p: 3.4, aisle: 'Dairy' },
  oats: { name: 'Oats', kcal: 379, p: 13, aisle: 'Staples' },
  rice: { name: 'Brown rice', kcal: 362, p: 7.5, aisle: 'Staples' },
  bread: { name: 'Brown bread', kcal: 250, p: 10, aisle: 'Staples' },
  pb: { name: 'Peanut butter', kcal: 590, p: 25, aisle: 'Staples' },
  oil: { name: 'Cooking oil', kcal: 884, p: 0, aisle: 'Staples' },
  potatoes: { name: 'Potatoes', kcal: 77, p: 2, aisle: 'Veg & fruit' },
  cabbage: { name: 'Cabbage', kcal: 25, p: 1.3, aisle: 'Veg & fruit' },
  carrots: { name: 'Carrots', kcal: 41, p: 0.9, aisle: 'Veg & fruit' },
  spinach: { name: 'Spinach', kcal: 23, p: 2.9, aisle: 'Veg & fruit' },
  onions: { name: 'Onions', kcal: 40, p: 1.1, aisle: 'Veg & fruit' },
  tomatoes: { name: 'Tomatoes', kcal: 18, p: 0.9, aisle: 'Veg & fruit' },
  frozen: { name: 'Frozen mixed vegetables', kcal: 65, p: 3, aisle: 'Veg & fruit' },
  bananas: { name: 'Bananas', kcal: 89, p: 1.1, aisle: 'Veg & fruit' },
  apples: { name: 'Apples', kcal: 52, p: 0.3, aisle: 'Veg & fruit' },
}

const MEALS = {
  oats: ['Oats with milk and banana', { oats: 50, milk: 200, bananas: 100 }],
  eggs: ['2 eggs on brown bread with tomato', { eggs: 110, bread: 40, tomatoes: 100 }],
  yog: ['Yoghurt, oats and apple', { yoghurt: 250, oats: 30, apples: 150 }],
  chickenRice: ['Chicken, rice and cabbage', { chicken: 150, rice: 50, cabbage: 150, carrots: 80, oil: 5 }],
  tunaPot: ['Tuna, potato and tomato salad', { tuna: 120, potatoes: 200, tomatoes: 150, onions: 30, oil: 5 }],
  lentilStew: ['Lentil and vegetable stew', { lentils: 80, onions: 60, carrots: 100, tomatoes: 150, spinach: 100, oil: 5 }],
  pilchards: ['Pilchards, rice and spinach', { pilchards: 150, rice: 50, spinach: 150, onions: 50 }],
  beanBowl: ['Bean and vegetable bowl with egg', { beans: 70, frozen: 150, eggs: 55, onions: 40, oil: 5 }],
  chickenSoup: ['Chicken and vegetable soup', { chicken: 150, potatoes: 100, cabbage: 150, carrots: 100, onions: 50 }],
  pbApple: ['Apple with peanut butter', { apples: 150, pb: 15 }],
  yogSnack: ['Yoghurt cup', { yoghurt: 200 }],
  egg: ['2 boiled eggs', { eggs: 110 }],
}

export const PLAN = [
  ['oats', 'chickenRice', 'lentilStew', 'egg'],
  ['eggs', 'tunaPot', 'chickenSoup', 'yogSnack'],
  ['yog', 'beanBowl', 'pilchards', 'pbApple'],
  ['oats', 'lentilStew', 'chickenRice', 'egg'],
  ['eggs', 'chickenSoup', 'tunaPot', 'yogSnack'],
  ['yog', 'pilchards', 'beanBowl', 'egg'],
  ['oats', 'tunaPot', 'chickenRice', 'yogSnack'],
].map((day) => day.map((k) => MEALS[k]))

export const EXERCISES = [
  { id: 'jacks', name: 'Jumping jacks', does: 'Burns energy, warms you up', tip: 'Land softly. Low impact: step one foot out at a time.' },
  { id: 'squat', name: 'Squats', does: 'Tones thighs and bum', tip: 'Sit back, chest up, weight in your heels, knees follow your toes.' },
  { id: 'pushup', name: 'Knee push-ups', does: 'Tones chest, arms and core', tip: 'Straight line from head to knees. Too hard? Hands on a table.' },
  { id: 'bridge', name: 'Glute bridge', does: 'Tones bum and lower back', tip: 'Push through heels, squeeze at the top, do not arch your back.' },
  { id: 'deadbug', name: 'Dead bug', does: 'Deep lower-belly muscles', tip: 'Lower back stays pressed to the floor. Breathe out as you reach.' },
  { id: 'revcrunch', name: 'Reverse crunch', does: 'Lower abs', tip: 'Curl your hips up slowly. Do not swing your legs.' },
  { id: 'plank', name: 'Forearm plank', does: 'Whole core', tip: 'Elbows under shoulders, squeeze belly and bum, keep breathing.' },
  { id: 'climber', name: 'Mountain climbers', does: 'Core and cardio', tip: 'Hips level. Slow steps are fine.' },
]
