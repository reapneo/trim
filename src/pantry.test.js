import test from 'node:test'
import assert from 'node:assert/strict'
import { guessFood, missing, cook } from './pantry.js'
import { RECIPES } from './recipes.js'
import { FOODS } from './data.js'

test('recognises scanned products', () => {
  assert.equal(guessFood('Lucky Star pilchards in tomato sauce'), 'pilchards')
  assert.equal(guessFood('Tuna chunks in sunflower oil'), 'tuna')
  assert.equal(guessFood('Free range eggs'), 'eggs')
  assert.equal(guessFood('Apple juice'), '')
  assert.equal(guessFood('Boiled sweets'), '')
  assert.equal(guessFood('Tomato sauce'), '')
  assert.equal(guessFood('Full Cream Milk · Fair Cape'), 'fullmilk')
  assert.equal(guessFood('Long Life UHT Low Fat Milk'), 'milk')
  assert.deepEqual(cook([{ id: 1, food: 'fullmilk', grams: 500 }], { milk: 200 }), [{ id: 1, food: 'fullmilk', grams: 300 }])
})

test('cooking uses up stock', () => {
  const pantry = [{ id: 1, food: 'eggs', grams: 100 }, { id: 2, food: 'eggs', grams: 100 }, { id: 3, food: 'oil', grams: null }]
  assert.deepEqual(missing(pantry, { eggs: 165, oil: 5 }), [])
  assert.deepEqual(missing(pantry, { eggs: 165, spinach: 100 }, 2), ['eggs', 'spinach'])
  assert.deepEqual(cook(pantry, { eggs: 165, oil: 5 }), [{ id: 2, food: 'eggs', grams: 35 }, { id: 3, food: 'oil', grams: null }])
  assert.equal(pantry[0].grams, 100)
})

test('every recipe is complete', () => {
  for (const r of RECIPES) {
    assert.ok(r.mins > 0 && r.steps.length, r.name)
    for (const food of Object.keys(r.items)) assert.ok(FOODS[food], `${r.name}: ${food}`)
  }
})
