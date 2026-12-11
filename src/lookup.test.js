import test from 'node:test'
import assert from 'node:assert/strict'
import { parseProduct, parseUsda } from './lookup.js'

test('keeps products that lack kcal', () => {
  assert.equal(parseProduct({ product: { product_name: 'A', nutriments: { 'energy-kj_100g': 418.4 } } }).kcal, 100)
  assert.equal(parseProduct({ product: { product_name_en: 'B' } }).kcal, '')
  assert.equal(parseProduct({ status: 0 }), null)
})

test('usda only accepts the exact barcode', () => {
  const json = { foods: [{ gtinUpc: '00038000138416', description: 'Crisps', foodNutrients: [{ nutrientId: 1008, value: 536 }] }] }
  assert.equal(parseUsda(json, '0038000138416').kcal, 536)
  assert.equal(parseUsda(json, '123456'), null)
})
