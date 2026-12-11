import test from 'node:test'
import assert from 'node:assert/strict'
import { hits, allowed, mealPlan } from './avoid.js'
import { shoppingList } from './calc.js'

test('matches groups and typed words', () => {
  assert.deepEqual(hits('Streaky bacon', ['Pork', 'Fish']), ['Pork'])
  assert.deepEqual(hits('Peanut butter', ['Dairy']), [])
  assert.deepEqual(hits('Tomatoes', ['tomatoes']), ['tomatoes'])
  assert.deepEqual(hits('Pineapple', ['apples']), [])
  assert.deepEqual(hits('Apples', ['apples']), ['apples'])
  assert.deepEqual(hits('Rice (brown)', ['(']), [])
})

test('plan and shopping list leave excluded foods out', () => {
  const avoid = ['Fish', 'Eggs']
  for (const meal of mealPlan(avoid).flat()) assert.ok(allowed(meal[1], avoid), meal[0])
  const ids = shoppingList(1, avoid).map((i) => i.id)
  assert.ok(ids.length && !ids.some((id) => ['eggs', 'tuna', 'pilchards'].includes(id)))
})
