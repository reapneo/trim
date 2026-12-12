// Grams are per serving, using only foods in data.js. Water and seasonings are in SEASONING so every step has its ingredients listed.
import { PLAN } from './data.js'

const STEPS = {
  'Oats with milk and banana': [8, ['Simmer the oats in the milk for 4–5 minutes, stirring, adding a splash of water if thick.', 'Slice the banana on top and add a pinch of cinnamon.']],
  '2 eggs on brown bread with tomato': [10, ['Poach or boil the eggs (6 minutes for soft yolks).', 'Toast the bread, top with sliced tomato and the eggs, season with pepper.']],
  'Yoghurt, oats and apple': [5, ['Grate or chop the apple.', 'Layer with the yoghurt and oats. Eat now, or leave overnight in the fridge.']],
  'Chicken, rice and cabbage': [35, ['Boil the rice for 25–30 minutes, then drain.', 'Brown the seasoned chicken in the oil, 6 minutes a side, until no pink is left.', 'Add sliced cabbage, carrot and a splash of water, cover and steam for 8 minutes.']],
  'Tuna, potato and tomato salad': [25, ['Boil cubed potatoes for 15 minutes until tender, drain and cool a little.', 'Toss with drained tuna, chopped tomato and onion, the oil and a dash of vinegar.']],
  'Lentil and vegetable stew': [35, ['Fry chopped onion and carrot in the oil for 5 minutes with garlic and any spice you like.', 'Add rinsed lentils, tomatoes and water to cover well. Simmer for 25 minutes.', 'Stir in the spinach for the last 3 minutes.']],
  'Pilchards, rice and spinach': [30, ['Boil the rice for 25–30 minutes.', 'Fry the onion in the pan with a spoon of the pilchard sauce, add spinach until it wilts.', 'Warm the pilchards through on top and serve over the rice.']],
  'Bean and vegetable bowl with egg': [20, ['Soak dried beans overnight, then boil hard for 10 minutes and simmer about 1 hour until soft. Cook a big batch and freeze.', 'Fry the onion in the oil, add the frozen vegetables and cooked beans for 8 minutes.', 'Top with a boiled or fried egg.']],
  'Chicken and vegetable soup': [45, ['Put chicken, chopped onion and water in a pot and simmer for 20 minutes.', 'Add potato, carrot and cabbage and simmer for 15 minutes more.', 'Shred the chicken back into the pot and season.']],
  'Apple with peanut butter': [3, ['Slice the apple and spread thinly with the peanut butter.']],
  'Yoghurt cup': [2, ['Spoon into a cup. Cinnamon adds flavour without sugar.']],
  '2 boiled eggs': [10, ['Boil for 9 minutes, cool in cold water and peel.']],
}

const EXTRA = [
  ['Spinach and onion omelette', { eggs: 165, spinach: 100, onions: 40, oil: 5 }, 12, ['Fry the onion in the oil for 3 minutes, add spinach until wilted.', 'Pour over beaten eggs, cover and cook on low for 4 minutes, then fold.']],
  ['Cabbage and egg stir-fry', { cabbage: 200, carrots: 60, eggs: 110, onions: 40, oil: 5 }, 15, ['Stir-fry onion, carrot and shredded cabbage in the oil for 8 minutes.', 'Push aside, scramble the eggs in the gap, then mix together.']],
  ['Banana oat pancakes', { bananas: 100, oats: 40, eggs: 55, oil: 3 }, 15, ['Mash the banana, mix with the egg and oats, and rest 5 minutes.', 'Cook small pancakes in a lightly oiled pan, 2 minutes a side.']],
  ['Chicken and tomato stew', { chicken: 150, tomatoes: 200, onions: 60, carrots: 80, potatoes: 120, oil: 5 }, 40, ['Brown the chicken in the oil, then add onion for 3 minutes.', 'Add tomatoes, carrot, potato, spices and a cup of water. Cover and simmer for 25 minutes.']],
  ['Bean and tomato soup', { beans: 60, tomatoes: 200, onions: 50, carrots: 80, oil: 3 }, 25, ['Fry onion and carrot in the oil for 5 minutes.', 'Add tomatoes, cooked beans and the water, simmer 15 minutes, then mash roughly.']],
  ['Peanut butter banana oats', { oats: 50, milk: 150, bananas: 80, pb: 15 }, 8, ['Simmer the oats in the milk for 5 minutes, adding water if thick.', 'Stir in the peanut butter and top with sliced banana.']],
  ['Apple cinnamon overnight oats', { oats: 45, yoghurt: 200, apples: 100 }, 5, ['Grate the apple and mix with the oats, yoghurt and a pinch of cinnamon.', 'Cover and leave in the fridge overnight.']],
  ['Scrambled eggs with spinach on toast', { eggs: 110, spinach: 80, bread: 40, oil: 3 }, 10, ['Wilt the spinach in the oil for 2 minutes.', 'Add beaten eggs and stir gently on low until just set.', 'Serve on toast.']],
  ['Chicken stir-fry with frozen vegetables', { chicken: 150, frozen: 200, onions: 40, rice: 40, oil: 5 }, 30, ['Boil the rice for 25 to 30 minutes.', 'Cut the chicken into strips and brown in the oil for 8 minutes until no pink is left.', 'Add onion and frozen vegetables and stir-fry for 7 minutes. Serve on the rice.']],
  ['Baked potato with tuna and yoghurt', { potatoes: 250, tuna: 100, yoghurt: 50, tomatoes: 80 }, 20, ['Prick the potato and microwave 8 to 10 minutes until soft.', 'Mix drained tuna with yoghurt and chopped tomato.', 'Split the potato and fill it.']],
  ['Lentil and potato curry', { lentils: 70, potatoes: 120, tomatoes: 150, onions: 60, spinach: 80, oil: 5 }, 35, ['Fry onion in the oil, then add curry spice and garlic for 1 minute.', 'Add rinsed lentils, cubed potato, tomatoes and water to cover. Simmer 25 minutes.', 'Stir in spinach until wilted.']],
  ['Pilchard fish cakes with cabbage', { pilchards: 120, potatoes: 150, eggs: 30, cabbage: 150, carrots: 50, oil: 5 }, 30, ['Boil and mash the potato.', 'Mix with mashed pilchards and egg, shape into cakes and fry in the oil 4 minutes a side.', 'Serve with shredded cabbage and carrot, raw or steamed.']],
  ['Bean and cabbage skillet', { beans: 60, cabbage: 200, tomatoes: 120, onions: 50, oil: 5 }, 20, ['Fry onion in the oil for 3 minutes, add shredded cabbage for 6 minutes.', 'Add tomatoes and cooked beans, season with paprika and simmer 8 minutes.']],
  ['Chicken salad bowl', { chicken: 150, tomatoes: 120, carrots: 80, cabbage: 100, yoghurt: 40, bread: 40 }, 25, ['Cook the chicken about 15 minutes until no pink is left, then slice.', 'Toss shredded cabbage, carrot and tomato with the yoghurt and pepper.', 'Top with chicken and serve with the bread.']],
  ['Frozen banana yoghurt', { bananas: 120, yoghurt: 150 }, 5, ['Freeze sliced banana for a few hours.', 'Mash or blend with the yoghurt until thick.']],
  ['Tuna and egg sandwich', { tuna: 80, eggs: 55, bread: 80, tomatoes: 60, yoghurt: 30 }, 12, ['Boil the egg and chop it.', 'Mix with drained tuna and the yoghurt, season, and fill the bread with tomato.']],
]

// [amount, unit, name] per serving
const water = (ml) => [ml, 'ml', 'water']
const salt = [0.25, 'tsp', 'salt'], pepper = [1, 'pinch', 'pepper'], cinnamon = [0.25, 'tsp', 'cinnamon'], garlic = [1, 'clove', 'garlic']
const SEASONING = {
  'Oats with milk and banana': [water(50), cinnamon],
  '2 eggs on brown bread with tomato': [water(500), pepper],
  'Chicken, rice and cabbage': [water(300), salt, pepper],
  'Tuna, potato and tomato salad': [water(500), [1, 'tsp', 'vinegar']],
  'Lentil and vegetable stew': [water(300), garlic, [1, 'tsp', 'mixed spice']],
  'Pilchards, rice and spinach': [water(250)],
  'Bean and vegetable bowl with egg': [water(750)],
  'Chicken and vegetable soup': [water(500), salt, pepper],
  'Yoghurt cup': [cinnamon],
  '2 boiled eggs': [water(500)],
  'Chicken and tomato stew': [water(250), [1, 'tsp', 'mixed spice']],
  'Bean and tomato soup': [water(500)],
  'Tuna and egg sandwich': [water(500), salt, pepper],
  'Peanut butter banana oats': [water(50)],
  'Apple cinnamon overnight oats': [cinnamon],
  'Chicken stir-fry with frozen vegetables': [water(250)],
  'Lentil and potato curry': [water(350), garlic, [2, 'tsp', 'curry spice']],
  'Pilchard fish cakes with cabbage': [water(500)],
  'Bean and cabbage skillet': [[1, 'tsp', 'paprika']],
  'Chicken salad bowl': [pepper],
}

const fromPlan = new Map(PLAN.flat().map(([name, items]) => [name, items]))

const list = [
  ...[...fromPlan].map(([name, items]) => ({ name, items, mins: STEPS[name]?.[0], steps: STEPS[name]?.[1] })),
  ...EXTRA.map(([name, items, mins, steps]) => ({ name, items, mins, steps })),
]

export const RECIPES = list.map((r) => ({ ...r, extras: SEASONING[r.name] ?? [] }))
