import test from 'node:test'
import { serving } from './calc.js'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { targets, stalled, planKcal, shoppingList, streak, week, ageFrom } from './calc.js'
import { PLAN, EXERCISES, WORKOUTS, routine } from './data.js'
import { nutrition } from './calc.js'

const woman = { sex: 'female', age: 30, height: 165, weight: 80, goal: 65 }

test('normal deficit', () => {
  const t = targets(woman)
  assert.ok(t.kcal > 1200 && t.kcal < 1800)
  assert.ok(t.perWeek > 0.3 && t.perWeek <= 0.75)
})

test('safety limits', () => {
  assert.equal(targets({ ...woman, age: 70, height: 150, weight: 50, goal: 45 }).kcal, 1200)
  assert.equal(targets({ ...woman, age: 16 }).losing, false)
  assert.equal(targets({ ...woman, pregnant: true }).losing, false)
  assert.equal(targets({ ...woman, goal: 40 }).safeGoal, 51)
})

test('stall detection', () => {
  const w = (date, kg) => ({ date, kg })
  assert.equal(stalled([w('2026-01-01', 80), w('2026-01-15', 79.9)]), true)
  assert.equal(stalled([w('2026-01-01', 80), w('2026-01-15', 79)]), false)
  assert.equal(stalled([w('2026-01-10', 80), w('2026-01-15', 80)]), false)
})

test('meal plan days are sensible', () => {
  assert.ok(planKcal > 1200 && planKcal < 1700, String(planKcal))
  for (const day of PLAN) {
    const p = day.reduce((t, [, i]) => t + nutrition(i).p, 0)
    assert.ok(p > 70, `protein ${p}`)
  }
  assert.ok(shoppingList(1).find((i) => i.id === 'eggs').amount.endsWith('eggs'))
})

test('age follows the birthday', () => {
  assert.equal(ageFrom('1990-06-15', '2026-06-14'), 35)
  assert.equal(ageFrom('1990-06-15', '2026-06-15'), 36)
  assert.equal(targets({ ...woman, age: 30, dob: '2015-01-01' }).losing, false) // date of birth wins over old age
})

test('dates', () => {
  assert.equal(week('2026-01-01', '2026-01-08'), 2)
  assert.equal(streak({ '2026-01-01': 1, '2026-01-02': 1 }, '2026-01-03'), 2)
  assert.equal(streak({ '2026-01-01': 1 }, '2026-01-03'), 0)
})

test('back-friendly routine', () => {
  const ids = routine(true).map((e) => e.id)
  assert.ok(ids.includes('birddog') && !['jacks', 'revcrunch', 'climber'].some((x) => ids.includes(x)))
  assert.equal(routine(false).length, 8)
  for (let n = 0; n < WORKOUTS.length; n++) {
    assert.ok(routine(false, n).length >= 7 && routine(true, n).length >= 5)
    assert.ok(routine(true, n).every((e) => !e.hardOnBack))
  }
  const mouth = ['slide', 'suction', 'backdown', 'aah'].map((x) => `mouth-${x}`)
  for (const id of [...EXERCISES.map((e) => e.id), ...mouth]) assert.ok(existsSync(`public/anim/${id}.webp`), id)
})

import { weekStats, recents } from './calc.js'

test('week stats and recents', () => {
  const log = [{ date: '2025-12-01', name: 'Old', kcal: 9, p: 0 }, { date: '2026-01-09', name: 'A', kcal: 2500, p: 1 }, { date: '2026-01-10', name: 'A', kcal: 500, p: 1 }, { date: '2026-01-10', name: 'B', kcal: 600, p: 1 }]
  assert.deepEqual(weekStats(log, 1800, '2026-01-10'), { days: 2, avg: 1800, onTarget: 1 })
  assert.deepEqual(recents(log, 2).map((e) => e.name), ['B', 'A'])
})

import { mealOf, weeklyRate, proteinFix, tipOf } from './calc.js'

test('meal, trend, protein and tip helpers', () => {
  assert.deepEqual([6, 12, 18, 22].map(mealOf), ['Breakfast', 'Lunch', 'Supper', 'Snack'])
  assert.equal(weeklyRate([{ date: '2026-01-01', kg: 80 }]), null)
  assert.equal(weeklyRate([{ date: '2026-01-01', kg: 80 }, { date: '2026-01-15', kg: 79 }]).toFixed(2), '-0.50')
  assert.equal(proteinFix(3).length, 0)
  assert.equal(proteinFix(50).length, 3)
  assert.ok(proteinFix(50)[0].startsWith('200 g'))
  assert.ok(tipOf('2026-01-01').length > 10)
})

import { bestStreak } from './calc.js'

test('best streak', () => {
  assert.equal(bestStreak({}), 0)
  assert.equal(bestStreak({ '2026-01-01': 1, '2026-01-02': 1, '2026-01-04': 1, '2026-01-05': 1, '2026-01-06': 1 }), 3)
})

import { mealType, bestFit } from './calc.js'

test('meal types, best fit and excluded protein ideas', () => {
  assert.deepEqual(['Oats with milk and banana', 'Yoghurt cup', 'Chicken and vegetable soup'].map(mealType), ['Breakfast', 'Snack', 'Main'])
  assert.equal(bestFit([{ items: { oats: 100 } }, { items: { tuna: 100 } }, { items: { oil: 100 } }], 400).items.tuna, 100)
  assert.ok(!proteinFix(50, (n) => /tuna/i.test(n)).some((s) => /tuna/.test(s)))
})

test('a meal shows the calories of the amounts it shows', () => {
  const m = serving({ eggs: 110, oats: 33 }, 1.19)
  assert.deepEqual(m.scaled, { eggs: 110, oats: 40 })
  assert.equal(m.kcal, nutrition(m.scaled).kcal)
})
