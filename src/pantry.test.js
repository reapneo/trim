import test from 'node:test'
import assert from 'node:assert/strict'
import { guessFood, missing, cook, tickFor, eatFromKitchen } from './pantry.js'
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

test('scanned items tick the list and finished ones untick', () => {
  const extra = [{ id: 'x', name: 'Bananas' }, { id: 'y', name: 'Dish soap' }]
  assert.deepEqual(tickFor('rice', 'Tastic Brown Rice', extra), ['rice'])
  assert.deepEqual(tickFor('fullmilk', 'Clover Full Cream Milk', extra), ['fullmilk', 'milk'])
  assert.deepEqual(tickFor('bananas', 'Loose bananas', extra), ['bananas', 'x'])
  assert.deepEqual(tickFor('', 'dish soap', extra), ['y'])
  const after = eatFromKitchen({ pantry: [{ id: 1, food: 'oats', grams: 50 }, { id: 2, food: 'fullmilk', grams: 500 }], ticked: { oats: true, milk: true } }, { oats: 50, milk: 200 })
  assert.deepEqual(after.ticked, { milk: true })
  assert.deepEqual(after.pantry, [{ id: 2, food: 'fullmilk', grams: 300 }])
  assert.deepEqual(missing([{ id: 1, food: 'fullmilk', grams: 500 }], { fullmilk: 200 }), [])
})

import { listCost } from './pantry.js'
import { alternatives, hits } from './avoid.js'

test('shopping cost uses the last price paid', () => {
  const bought = [{ name: 'Tastic Wholegrain Brown Rice', price: 55 }, { name: 'Tastic Wholegrain Brown Rice', price: 49 }, { name: 'Free range eggs', price: 0 }]
  const { total, unpriced } = listCost([{ id: 'rice', name: 'Brown rice' }, { id: 'eggs', name: 'Eggs' }, { id: 'x', name: 'Dish soap' }], bought)
  assert.equal(total, 55) // newest first
  assert.deepEqual(unpriced, ['Eggs', 'Dish soap'])
})

test('another meal never contains a food they do not eat', () => {
  const items = { oats: 50, milk: 200 }
  const alts = alternatives(items, ['fish', 'eggs'])
  assert.ok(alts.length > 0)
  for (const [name, i] of alts) assert.ok(!hits(name, ['fish', 'eggs']).length && !('eggs' in i) && !('pilchards' in i), name)
  assert.equal(new Set(alts.map((a) => a[0])).size, alts.length)
})
