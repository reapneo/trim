import test from 'node:test'
import assert from 'node:assert/strict'
import { parseProduct, parseUsda, cacheKey, validBarcode } from './lookup.js'

test('weighed items are remembered whatever the price', () => {
  assert.equal(cacheKey('2012345004990'), cacheKey('2012345012997'))
  assert.equal(cacheKey('6001205051778'), '6001205051778')
  assert.equal(cacheKey('20123451'), '20123451') // short shop codes are whole product numbers
})

test('rejects mistyped barcodes', () => {
  assert.ok(validBarcode('6007414004383') && validBarcode('3017620422003') && validBarcode('012345678905'))
  assert.ok(!validBarcode('6007414004384') && !validBarcode('3017620422030') && !validBarcode('12'))
  assert.ok(validBarcode('2012345004990')) // in-store labels are not checked
})

test('keeps products that lack kcal', () => {
  assert.equal(parseProduct({ product: { product_name: 'A', nutriments: { 'energy-kj_100g': 418.4 } } }).kcal, 100)
  assert.equal(parseProduct({ product: { product_name_en: 'B' } }).kcal, '')
  assert.equal(parseProduct({ status: 0 }), null)
})

test('copes with search results and kilojoule mistakes', () => {
  const p = parseProduct({ product: { product_name: 'Maize meal', brands: ['xx:Iwisa'], nutriments: { 'energy-kcal_100g': 1390 } } })
  assert.equal(p.name, 'Maize meal · Iwisa')
  assert.equal(p.kcal, 332)
  assert.equal(parseProduct({ product: { product_name: 'Plain' } }).name, 'Plain')
})

test('usda only accepts the exact barcode', () => {
  const json = { foods: [{ gtinUpc: '00038000138416', description: 'Crisps', foodNutrients: [{ nutrientId: 1008, value: 536 }] }] }
  assert.equal(parseUsda(json, '0038000138416').kcal, 536)
  assert.equal(parseUsda(json, '123456'), null)
})

import { variants } from './lookup.js'

test('finds energy per serving, other-language names and brand-only products', () => {
  const a = parseProduct({ product: { product_name: 'Soup', serving_quantity: 250, nutriments: { 'energy-kcal_serving': 100, proteins_serving: 5 } } })
  assert.equal(a.kcal, 40)
  assert.equal(a.p, 2)
  assert.equal(parseProduct({ product: { product_name_af: 'Melk', nutriments: { 'energy-kcal_100g': 60 } } }).name, 'Melk')
  assert.equal(parseProduct({ product: { brands: 'Koo', quantity: '410 g' } }).name, 'Koo 410 g')
  assert.equal(parseProduct({ product: {} }), null)
})

test('barcode variants', () => {
  assert.deepEqual(variants('049000028911'), ['049000028911', '0049000028911'])
  assert.deepEqual(variants('0049000028911'), ['0049000028911', '049000028911'])
  assert.deepEqual(variants('6001068012000'), ['6001068012000'])
})
