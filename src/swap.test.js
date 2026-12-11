import test from 'node:test'
import assert from 'node:assert/strict'
import { swap } from './swap.js'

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

test('finds a healthier product in the same category', () => {
  const list = { a: ['Sweet yoghurt', 120, 3, 1, '', 'dairies yogurts'], b: ['Plain high protein yoghurt', 70, 9, 1, '', 'dairies yogurts'], c: ['Crisps', 500, 5, 1, '', 'potato-crisps'] }
  assert.equal(healthier(list, { code: 'a', tags: 'dairies yogurts', kcal: 120, p: 3 })?.code, 'b')
  assert.equal(healthier(list, { code: 'a', tags: 'dairies yogurts', kcal: 120, p: 3 }, (n) => /plain/i.test(n)), null)
  assert.equal(healthier(list, { code: 'b', tags: 'dairies yogurts', kcal: 70, p: 9 }), null)
})
