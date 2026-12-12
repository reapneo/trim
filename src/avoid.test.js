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
