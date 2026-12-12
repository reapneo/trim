import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { find, searchList } from './offline.js'

const list = { '0012345678905': ['Super Maize Meal · Iwisa', 360, 7, 100, 1000, 'flours'] }

test('finds by barcode and by words', () => {
  assert.equal(find(list, '012345678905').kcal, 360) // 12-digit scan of a 13-digit entry
  assert.equal(find(list, '999'), undefined)
  assert.equal(searchList(list, 'iwisa maize').length, 1)
  assert.equal(searchList(list, 'iwisa rice').length, 0)
  assert.equal(searchList(list, '  ').length, 0)
  assert.equal(searchList({ 1: ['Nameless soup', '', 0, 100, '', ''] }, 'soup').length, 0) // no calories: not offered
})

test('the shipped list is usable', () => {
  const rows = Object.values(JSON.parse(readFileSync(new URL('../public/sa-products.json', import.meta.url))))
  assert.ok(rows.length > 3000)
  assert.ok(rows.every(([name, kcal]) => name && (kcal === '' || (kcal >= 0 && kcal <= 900))))
})

import { sameMaker } from './offline.js'

test('suggests products from the same maker by barcode prefix', () => {
  const list = { 6001068011111: ['Koo Beans · Koo', 90, 5, 100, 410, ''], 6001068012222: ['Koo Peas · Koo', 60, 4, 100, 410, ''], 6009999999999: ['Other', 1, 1, 1, 1, ''] }
  assert.deepEqual(sameMaker(list, '6001068013333').map((p) => p.name), ['Koo Beans · Koo', 'Koo Peas · Koo'])
  assert.deepEqual(sameMaker(list, '6007777777777'), [])
})

import { estimate } from './offline.js'

test('estimates calories only from near-identical names that agree', () => {
  const list = { 1: ['Full Cream Milk 2L · Clover', 64, 3.3], 2: ['Full cream milk · Parmalat', 62, 3.2], 3: ['Dark roast coffee · Jacobs', 2, 0], 4: ['Chocolate slab mint · A', 500, 5], 5: ['Chocolate slab mint · B', 90, 1], 6: ['Full cream milk · X', '', 0] }
  assert.equal(estimate(list, 'Full Cream Milk · Fair Cape', '6').kcal, 64)
  assert.equal(estimate(list, 'Mint chocolate slab', '9'), null) // the matches disagree
  assert.equal(estimate(list, 'Mars · Mars', '9'), null)
  assert.equal(estimate(list, 'Tomato soup mix', '9'), null)
})
