import test from 'node:test'
import assert from 'node:assert/strict'
import { parseGarmin } from './garmin.js'
import { bpm } from './heart.js'

test('reads Garmin activity CSV', () => {
  const csv = 'Activity Type,Date,Title,Calories,Time\r\nRunning,2026-12-05 07:12:03,"Morning, run","1,234",00:40:00\r\nWalking,2026-12-05 18:00:00,Walk,150,00:30:00\r\nWalking,05/12/2026,Odd,99,1\r\n'
  assert.deepEqual(parseGarmin(csv), { '2026-12-05': 1384 })
  assert.equal(parseGarmin('a,b\n1,2'), null)
})

test('reads heart rate in 8 and 16 bit form', () => {
  assert.equal(bpm(new DataView(new Uint8Array([0, 72]).buffer)), 72)
  assert.equal(bpm(new DataView(new Uint8Array([1, 0x2c, 0x01]).buffer)), 300)
})
