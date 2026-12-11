// Grams are per serving, using only foods in data.js. Salt, pepper, garlic, spices, vinegar and water are assumed.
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
  ['Bean and tomato soup', { beans: 60, tomatoes: 200, onions: 50, carrots: 80, oil: 3 }, 25, ['Fry onion and carrot in the oil for 5 minutes.', 'Add tomatoes, cooked beans and 2 cups of water, simmer 15 minutes, then mash roughly.']],
  ['Tuna and egg sandwich', { tuna: 80, eggs: 55, bread: 80, tomatoes: 60, yoghurt: 30 }, 12, ['Boil the egg and chop it.', 'Mix with drained tuna and the yoghurt, season, and fill the bread with tomato.']],
]

const fromPlan = new Map(PLAN.flat().map(([name, items]) => [name, items]))

export const RECIPES = [
  ...[...fromPlan].map(([name, items]) => ({ name, items, mins: STEPS[name]?.[0], steps: STEPS[name]?.[1] })),
  ...EXTRA.map(([name, items, mins, steps]) => ({ name, items, mins, steps })),
]
