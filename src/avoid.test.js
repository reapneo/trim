import test from 'node:test'
import assert from 'node:assert/strict'
import { FOODS } from './data.js'
import { hits, allowed, mealPlan, adapt, replacement, choices } from './avoid.js'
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
