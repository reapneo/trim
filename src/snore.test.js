import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { MOVES, REPS, repSeconds, position } from './snore.js'

// total playing time of an animated WebP: the sum of its frame (ANMF) durations
const seconds = (file) => {
  const b = readFileSync(file)
  let ms = 0
  for (let i = 12; i + 8 <= b.length; i += 8 + b.readUInt32LE(i + 4) + (b.readUInt32LE(i + 4) & 1))
    if (b.toString('ascii', i, i + 4) === 'ANMF') ms += b.readUIntLE(i + 20, 3)
  return ms / 1000
}

test('the counter and the animation take the same time', () => {
  for (const m of MOVES) assert.ok(Math.abs(seconds(`public/anim/mouth-${m.id}.webp`) - repSeconds(m)) < 0.1, m.id)
})

test('counts through steps and repetitions', () => {
  const suction = MOVES[1]
  assert.deepEqual(position(suction, 0), { rep: 1, step: 0, say: 'Suck up', left: 1 })
  assert.deepEqual(position(suction, 1.5), { rep: 1, step: 1, say: 'Hold', left: 5 })
  assert.deepEqual(position(suction, 8), { rep: 2, step: 0, say: 'Suck up', left: 1 })
  assert.equal(position(suction, 8 * REPS), null)
})
