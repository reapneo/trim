import test from 'node:test'
import assert from 'node:assert/strict'
import { FOODS } from './data.js'
import { hits, allowed, mealPlan, adapt, replacement, choices, dress, keeps } from './avoid.js'
import { RECIPES } from './recipes.js'
import { shoppingList } from './calc.js'

test('matches groups and typed words', () => {
  assert.deepEqual(hits('Streaky bacon', ['Pork', 'Fish']), ['Pork'])
  assert.deepEqual(hits('Peanut butter', ['Dairy']), [])
  assert.deepEqual(hits('Tomatoes', ['tomatoes']), ['tomatoes'])
  assert.deepEqual(hits('Pineapple', ['apples']), [])
  assert.deepEqual(hits('Apples', ['apples']), ['apples'])
  assert.deepEqual(hits('Rice (brown)', ['(']), [])
})

test('every recipe choice excludes the ingredient it names', () => {
  for (const id of Object.keys(FOODS)) {
    const [[entry]] = choices({ [id]: 100 })
    assert.ok(!allowed({ [id]: 100 }, [entry]), id)
  }
  assert.ok(choices({ tuna: 100 }).some(([entry]) => entry === 'Fish'))
})

test('swaps in a replacement', () => {
  assert.equal(replacement('tuna', ['Fish']), 'chicken')
  assert.equal(replacement('milk', ['Dairy']), null)
  const a = adapt({ tuna: 120, potatoes: 200 }, ['Fish'])
  assert.deepEqual(Object.keys(a.items), ['chicken', 'potatoes'])
  assert.deepEqual(a.swaps, [['tuna', 'chicken']])
  assert.ok(allowed(adapt({ milk: 200, oats: 50 }, ['Dairy', 'Gluten']).items, ['Dairy', 'Gluten']))
})

test('plan and shopping list leave excluded foods out', () => {
  const avoid = ['Fish', 'Eggs']
  for (const meal of mealPlan(avoid).flat()) assert.ok(allowed(meal[1], avoid), meal[0])
  const ids = shoppingList(1, avoid).map((i) => i.id)
  assert.ok(ids.length && !ids.some((id) => ['eggs', 'tuna', 'pilchards'].includes(id)))
})

test('excluded foods disappear from the name, amounts and steps of every recipe', () => {
  for (const avoid of [['Fish'], ['Eggs'], ['Dairy'], ['Meat', 'Fish'], ['Gluten', 'Eggs', 'Dairy'], ['cinnamon', 'garlic', 'tomatoes']]) {
    for (const r of RECIPES.filter((x) => keeps(x.items, avoid))) {
      const d = dress(r, avoid)
      assert.ok(allowed(d.items, avoid), r.name)
      assert.deepEqual(hits(`${d.name} ${d.steps.join(' ')}`, avoid), [], `${r.name} without ${avoid}: ${d.name} / ${d.steps.join(' ')}`)
    }
  }
  const d = dress(RECIPES.find((r) => r.name === 'Tuna, potato and tomato salad'), ['Fish'])
  assert.equal(d.name, 'Chicken with potatoes, tomatoes and onions')
  assert.ok(d.steps.some((s) => /\d+ g chicken/.test(s)))
})

test('every food and seasoning named in a step is in that recipe list with an amount', () => {
  const FOOD_WORDS = { chicken: /chicken/, tuna: /tuna/, pilchards: /pilchard/, eggs: /\beggs?\b/, lentils: /lentil/, beans: /\bbeans?\b/, yoghurt: /yoghurt/, milk: /\bmilk\b/, oats: /\boats?\b/, rice: /\brice\b/, bread: /bread|toast/, pb: /peanut butter/, oil: /\boil(ed)?\b/, potatoes: /potato/, cabbage: /cabbage/, carrots: /carrot/, spinach: /spinach/, onions: /onion/, tomatoes: /tomato/, frozen: /frozen veg/, bananas: /banana/, apples: /\bapple/ }
  const SEASON_WORDS = ['water', 'salt', 'pepper', 'cinnamon', 'garlic', 'spice', 'vinegar', 'paprika', 'curry']
  for (const avoid of [[], ['Fish'], ['Dairy', 'Eggs'], ['Meat', 'Gluten']]) {
    for (const r of RECIPES.filter((x) => keeps(x.items, avoid))) {
      const d = dress(r, avoid)
      const text = d.steps.join(' ').toLowerCase()
      for (const [id, re] of Object.entries(FOOD_WORDS)) if (re.test(text)) assert.ok(id in d.items || (id === 'oil' && /oiled/.test(text)), `${d.name}: steps name ${id}`)
      for (const w of SEASON_WORDS) if (new RegExp(`\\b${w}`).test(text)) assert.ok(d.extras.some((x) => x[2].includes(w)), `${d.name}: no amount for ${w}`)
      if (/\bseason(ed)?\b/.test(text) && !avoid.length) assert.ok(d.extras.some((x) => /salt|pepper|paprika|spice/.test(x[2])), `${d.name}: season with what?`)
      if (/\b(boil|poach|simmer)/.test(text) && !/in the milk/.test(text)) assert.ok(d.extras.some((x) => x[2] === 'water') || /tomatoes/.test(text), `${d.name}: no water`)
    }
  }
})
