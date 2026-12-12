import test from 'node:test'
import assert from 'node:assert/strict'
import { swap } from './swap.js'
import { FOODS } from './data.js'

const name = (x) => swap(x)?.name

test('suggests a better cheap staple', () => {
  assert.equal(name({ name: 'Coca-Cola', kcal: 42, p: 0 }), 'Water or unsweetened tea')
  assert.equal(name({ name: 'Nutella', tags: 'en:breakfasts en:desserts en:sweet-spreads', kcal: 539, p: 6.3 }), 'Bananas')
  assert.equal(name({ name: 'Frosted flakes', tags: 'en:breakfast-cereals', kcal: 380, p: 5 }), 'Oats')
  assert.equal(name({ name: 'Mystery crackers', kcal: 480, p: 7 }), 'Apples')
})

test('leaves good or unknown foods alone', () => {
  assert.equal(swap({ name: 'Pilchards in tomato sauce', kcal: 130, p: 18 }), null)
  assert.equal(swap({ name: 'Oats', tags: 'en:cereals', kcal: 379, p: 13 }), null)
  assert.equal(swap({ name: 'Diet cola', kcal: 1, p: 0 }), null)
  assert.equal(swap({ name: 'Peanut butter', kcal: 590, p: 25 }), null)
  assert.equal(swap({ name: 'Cola', kcal: '', p: '' }), null)
})

import { rate, healthier } from './swap.js'

test('rates foods', () => {
  assert.equal(rate({ name: 'Coca-Cola', kcal: 42, p: 0 }), 'unhealthy')
  assert.equal(rate({ name: 'Pilchards', kcal: 130, p: 18 }), 'healthy')
  assert.equal(rate({ name: 'White bread', kcal: 250, p: 8 }), 'okay')
  assert.equal(rate({ name: 'x', kcal: '' }), null)
})

test('does not condemn plain dry staples', () => {
  const brown = { name: 'Wholegrain Brown Rice · Tastic', tags: 'cereal-grains rices brown-rices', kcal: 358, p: 9 }
  assert.equal(rate(brown), 'healthy')
  assert.equal(swap(brown), null)
  assert.equal(rate({ name: 'Brown rice', kcal: 362, p: 7.5 }), 'healthy')
  assert.equal(rate({ name: 'Super maize meal', kcal: 350, p: 7 }), 'okay')
  assert.equal(rate({ name: 'Salted brown rice cakes', kcal: 394, p: 7 }), 'unhealthy')
})

test('nothing on the shopping list is called unhealthy', () => {
  for (const [id, f] of Object.entries(FOODS)) assert.notEqual(rate(f), 'unhealthy', id)
  assert.notEqual(rate({ name: 'Instant Oats · Bokomo', kcal: 367, p: 13 }), 'unhealthy')
  assert.equal(rate({ name: 'Chocolate flavoured milk', kcal: 63, p: 3 }), 'unhealthy')
})

test('finds a healthier product in the same category', () => {
  const list = { a: ['Sweet yoghurt', 120, 3, 1, '', 'dairies yogurts'], b: ['Plain high protein yoghurt', 70, 9, 1, '', 'dairies yogurts'], c: ['Crisps', 500, 5, 1, '', 'potato-crisps'] }
  assert.equal(healthier(list, { code: 'a', tags: 'dairies yogurts', kcal: 120, p: 3 })?.code, 'b')
  assert.equal(healthier(list, { code: 'a', tags: 'dairies yogurts', kcal: 120, p: 3 }, (n) => /plain/i.test(n)), null)
  assert.equal(healthier(list, { code: 'b', tags: 'dairies yogurts', kcal: 70, p: 9 }), null)
})
