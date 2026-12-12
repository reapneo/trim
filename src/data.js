// kcal and protein per 100 g, as bought (raw / dry). Typical values, rounded.
export const FOODS = {
  eggs: { name: 'Eggs', kcal: 143, p: 12.6, aisle: 'Protein', unit: ['egg', 55], buy: 'Large eggs, a tray of 18' },
  chicken: { name: 'Chicken thighs/drumsticks (no skin, no bone weight)', kcal: 120, p: 20, aisle: 'Protein', buy: 'Thighs or drumsticks, take the skin off. Not crumbed or ready-marinated' },
  pilchards: { name: 'Canned pilchards or sardines', kcal: 130, p: 18, aisle: 'Protein', buy: 'Lucky Star pilchards in tomato sauce, 400 g tins' },
  tuna: { name: 'Canned tuna in water', kcal: 110, p: 25, aisle: 'Protein', buy: 'Light meat tuna in water (not in oil), 170 g tins' },
  lentils: { name: 'Dried lentils', kcal: 352, p: 25, aisle: 'Protein', buy: 'Whole brown lentils, 500 g bag' },
  beans: { name: 'Dried beans', kcal: 333, p: 23, aisle: 'Protein', buy: 'Dry sugar beans, 500 g bag' },
  yoghurt: { name: 'Plain low-fat yoghurt', kcal: 63, p: 5.3, aisle: 'Dairy', buy: 'Low fat PLAIN yoghurt, 1 kg tub (e.g. Lancewood or Darling). Not flavoured' },
  milk: { name: 'Low-fat milk', kcal: 47, p: 3.4, aisle: 'Dairy', buy: 'Low fat (2%) milk, Clover or store brand' },
  fullmilk: { name: 'Full cream milk', kcal: 61, p: 3.2, aisle: 'Dairy', buy: 'Full cream milk, Clover or store brand' },
  oats: { name: 'Oats', kcal: 379, p: 13, aisle: 'Staples', buy: 'Jungle or Bokomo oats, 1 kg. Not the flavoured sachets' },
  rice: { name: 'Brown rice', kcal: 362, p: 7.5, aisle: 'Staples', buy: 'Tastic Wholegrain Brown Rice, or any plain brown rice' },
  bread: { name: 'Brown bread', kcal: 250, p: 10, aisle: 'Staples', buy: 'Brown or whole-wheat loaf' },
  pb: { name: 'Peanut butter', kcal: 590, p: 25, aisle: 'Staples', buy: 'Black Cat No Added Sugar and Salt, 400 g' },
  oil: { name: 'Cooking oil', kcal: 884, p: 0, aisle: 'Staples', buy: 'Sunflower or canola oil, the smallest bottle' },
  potatoes: { name: 'Potatoes', kcal: 77, p: 2, aisle: 'Veg & fruit', buy: 'Loose or bagged, skins on' },
  cabbage: { name: 'Cabbage', kcal: 25, p: 1.3, aisle: 'Veg & fruit' },
  carrots: { name: 'Carrots', kcal: 41, p: 0.9, aisle: 'Veg & fruit' },
  spinach: { name: 'Spinach', kcal: 23, p: 2.9, aisle: 'Veg & fruit' },
  onions: { name: 'Onions', kcal: 40, p: 1.1, aisle: 'Veg & fruit' },
  tomatoes: { name: 'Tomatoes', kcal: 18, p: 0.9, aisle: 'Veg & fruit' },
  frozen: { name: 'Frozen mixed vegetables', kcal: 65, p: 3, aisle: 'Veg & fruit', buy: 'Plain frozen mixed veg, no sauce or butter' },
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

// hardOnBack is left out of the back-friendly routine; backOnly appears only in it.
export const EXERCISES = [
  { id: 'jacks', name: 'Jumping jacks', does: 'Burns energy, warms you up', muscles: 'Thighs, calves, shoulders', tip: 'Land softly. Low impact: step one foot out at a time.', hardOnBack: true },
  { id: 'march', name: 'Marching on the spot', does: 'Gentle warm-up', muscles: 'Front thighs, lower belly', tip: 'Stand tall, lift knees only as high as feels good. Hold a chair if you like.', backOnly: true },
  { id: 'squat', name: 'Squats', does: 'Tones thighs and bum', muscles: 'Front thighs, bum', tip: 'Sit back, chest up, weight in your heels, knees follow your toes.', backTip: 'Go half way down, or sit to a chair and stand up again.' },
  { id: 'pushup', name: 'Knee push-ups', does: 'Tones chest, arms and core', muscles: 'Chest, back of arms', tip: 'Straight line from head to knees. Too hard? Hands on a table.', backTip: 'Do them standing against a wall if your back sags.' },
  { id: 'bridge', name: 'Glute bridge', does: 'Tones bum and lower back', muscles: 'Bum, back of thighs', tip: 'Push through heels, squeeze at the top, do not arch your back.', backTip: 'Lift only as high as is comfortable.' },
  { id: 'deadbug', name: 'Dead bug', does: 'Deep lower-belly muscles', muscles: 'Belly', tip: 'Lower back stays pressed to the floor. Breathe out as you reach.', backTip: 'Move only the legs, or only the arms, if your back lifts.' },
  { id: 'birddog', name: 'Bird dog', does: 'Steadies your back', muscles: 'Lower back, bum', tip: 'Reach opposite arm and leg, hips level, back flat. Hold 3 seconds each side.', backOnly: true },
  { id: 'revcrunch', name: 'Reverse crunch', does: 'Lower abs', muscles: 'Lower belly', tip: 'Curl your hips up slowly. Do not swing your legs.', hardOnBack: true },
  { id: 'plank', name: 'Forearm plank', does: 'Whole core', muscles: 'Belly, sides, shoulders', tip: 'Elbows under shoulders, squeeze belly and bum, keep breathing.', backTip: 'Rest on your knees and hold for 10 seconds at a time.' },
  { id: 'climber', name: 'Mountain climbers', does: 'Core and cardio', muscles: 'Belly, front thighs, shoulders', tip: 'Hips level. Slow steps are fine.', hardOnBack: true },
  { id: 'highknees', name: 'High knees', does: 'Fast calorie burner', muscles: 'Front thighs, lower belly, calves', tip: 'Drive knees up to hip height, stay on the balls of your feet. Walk it if you need to.', hardOnBack: true },
  { id: 'punches', name: 'Standing punches', does: 'Tones arms and burns energy', muscles: 'Shoulders, arms, belly', tip: 'Soft knees, tight belly, punch straight ahead and pull back fast.' },
  { id: 'splitsquat', name: 'Split squats', does: 'Tones thighs and bum, one side at a time', muscles: 'Front thighs, bum', tip: 'Feet stay put, lower the back knee towards the floor. Swap legs halfway.', backTip: 'Go a quarter of the way down and hold a chair.' },
  { id: 'sumo', name: 'Sumo squats', does: 'Inner thighs and bum', muscles: 'Thighs, bum', tip: 'Feet wide, toes slightly out, knees push out over your toes.', backTip: 'Go half way down only.' },
  { id: 'legout', name: 'Side leg raises', does: 'Shapes hips and waist', muscles: 'Side of bum, waist', tip: 'Stand tall, lift the leg sideways without leaning. Alternate sides.', backTip: 'Hold a chair and lift lower.' },
  { id: 'kneeup', name: 'Standing knee-to-elbow', does: 'Works the waist without lying down', muscles: 'Sides of belly, front belly', tip: 'Bring knee and elbow towards each other, breathe out as you crunch.', backTip: 'Small movement, no twisting.' },
  { id: 'donkey', name: 'Donkey kicks', does: 'Lifts and tones the bum', muscles: 'Bum, back of thighs', tip: 'Knee stays bent, push your heel to the ceiling, back stays flat.', backTip: 'Lift only until your back wants to arch.' },
  { id: 'flutter', name: 'Flutter kicks', does: 'Lower belly', muscles: 'Lower belly, front thighs', tip: 'Lower back stays on the floor. Lift legs higher if it lifts.', hardOnBack: true },
]

// Four different workouts so the days are not all the same.
export const WORKOUTS = [
  { name: 'Full body', ids: ['jacks', 'march', 'squat', 'pushup', 'bridge', 'deadbug', 'birddog', 'revcrunch', 'plank', 'climber'] },
  { name: 'Belly focus', ids: ['march', 'highknees', 'kneeup', 'deadbug', 'flutter', 'birddog', 'revcrunch', 'plank', 'climber'] },
  { name: 'Legs and bum', ids: ['jacks', 'march', 'splitsquat', 'sumo', 'donkey', 'legout', 'birddog', 'bridge', 'squat'] },
  { name: 'Cardio burn', ids: ['jacks', 'march', 'highknees', 'punches', 'kneeup', 'sumo', 'birddog', 'pushup', 'climber'] },
]

export const routine = (backCare, n = 0) => {
  const byId = Object.fromEntries(EXERCISES.map((e) => [e.id, e]))
  return WORKOUTS[n % WORKOUTS.length].ids.map((id) => byId[id]).filter((e) => (backCare ? !e.hardOnBack : !e.backOnly))
}
