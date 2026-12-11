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
})

test('the shipped list is usable', () => {
  const rows = Object.values(JSON.parse(readFileSync(new URL('../public/sa-products.json', import.meta.url))))
  assert.ok(rows.length > 3000)
  assert.ok(rows.every(([name, kcal]) => name && kcal >= 0 && kcal <= 900))
})
