import test from 'node:test'
import assert from 'node:assert/strict'
import { parseLabel } from './label.js'

test('reads a kJ table with per 100 g first', () => {
  const text = 'TYPICAL NUTRITIONAL INFORMATION\n Per 100 g Per serving (30 g)\nEnergy (kJ) 1 570 471\nProtein (g) 12,5 3,8\nFat (g) 7 2'
  assert.deepEqual(parseLabel(text), { kcal: 375, p: 12.5 })
})

test('takes the per 100 column when serving is printed first', () => {
  assert.deepEqual(parseLabel('Per serving Per 100g\nEnergy 471kJ 1570kJ\nProtein 3.8g 12.5g'), { kcal: 375, p: 12.5 })
})

test('prefers kcal and rejects nonsense', () => {
  assert.deepEqual(parseLabel('Energy 268 kJ / 64 kcal\nProtein 3.3 g'), { kcal: 64, p: 3.3 })
  assert.equal(parseLabel('Ingredients: sugar, salt'), null)
  assert.equal(parseLabel('Energy 99999 kJ'), null)
})

test('copes with real text-recognition mistakes', () => {
  assert.deepEqual(parseLabel('Per 100 g Per serving (40 g)\nEnergy (kJ) 1570 628\nProtein (9) 11,2 4.5'), { kcal: 375, p: 11.2 })
  assert.deepEqual(parseLabel('Nutrient per 100 g per 30 g serving\nEnergy 2 180 kJ / 521 kcal654 kJ / 156 kcal\nProtein 6.49 199'), { kcal: 521, p: 6.4 })
  assert.deepEqual(parseLabel('Per serving 250 mIPer 100 mI\nEnergy 658 kJ 263 kJ\nProtein 80g 32g'), { kcal: 63, p: null })
})
