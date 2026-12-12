import { FOODS, PLAN } from './data.js'
import { mealPlan } from './avoid.js'

const DAY = 864e5
export const today = () => new Date().toLocaleDateString('en-CA') // local YYYY-MM-DD

export const nutrition = (items) =>
  Object.entries(items).reduce(
    (t, [id, g]) => ({ kcal: t.kcal + (FOODS[id].kcal * g) / 100, p: t.p + (FOODS[id].p * g) / 100 }),
    { kcal: 0, p: 0 },
  )

export const planKcal = PLAN.flat().reduce((t, [, items]) => t + nutrition(items).kcal, 0) / PLAN.length

// No weight loss of at least 0.2 kg against the newest weigh-in that is 14+ days older.
export function stalled(weights) {
  const last = weights.at(-1)
  if (!last) return false
  const old = weights.findLast((w) => Date.parse(last.date) - Date.parse(w.date) >= 14 * DAY)
  return !!old && old.kg - last.kg < 0.2
}

export const ageFrom = (dob, now = today()) => now.slice(0, 4) - dob.slice(0, 4) - (now.slice(5) < dob.slice(5))

// Mifflin-St Jeor. Floors and the underweight / under-18 / pregnancy guards are safety limits, do not remove.
export function targets(profile, weights = []) {
  const { sex, height, goal, pregnant } = profile
  const age = profile.dob ? ageFrom(profile.dob) : profile.age // profiles saved before date of birth only have age
  const kg = weights.at(-1)?.kg ?? profile.weight
  const bmr = 10 * kg + 6.25 * height - 5 * age + (sex === 'male' ? 5 : -161)
  const tdee = bmr * 1.375
  const minGoal = Math.ceil(18.5 * (height / 100) ** 2)
  const safeGoal = Math.max(goal, minGoal)
  const losing = age >= 18 && !pregnant && kg > safeGoal
  const floor = sex === 'male' ? 1500 : 1200
  const isStalled = losing && stalled(weights)
  const kcal = losing
    ? Math.round(Math.max(floor, tdee - Math.min(750, tdee * 0.25) - (isStalled ? 150 : 0)))
    : Math.round(tdee)
  const perWeek = losing ? Math.max(0, ((tdee - kcal) * 7) / 7700) : 0
  return {
    kg, kcal, losing, isStalled, safeGoal,
    protein: Math.round(1.6 * safeGoal),
    perWeek,
    weeks: perWeek ? Math.ceil((kg - safeGoal) / perWeek) : 0,
    goalRaised: safeGoal > goal,
  }
}

// shop and scale friendly: whole eggs, everything else to the nearest 5 g
const rounded = (food, g) => (food === 'eggs' ? Math.max(1, Math.round(g / 55)) * 55 : Math.max(5, Math.round(g / 5) * 5))

// A meal scaled to the person: the amounts to show and the calories of exactly those amounts.
export const serving = (items, factor) => {
  const scaled = Object.fromEntries(Object.entries(items).map(([f, g]) => [f, rounded(f, g * factor)]))
  return { scaled, ...nutrition(scaled) }
}

// Portion multiplier so the meal plan matches the calorie target.
export const portion = (kcal) => Math.min(1.6, Math.max(0.8, kcal / planKcal))

export const shoppingList = (factor, avoid) => {
  const grams = {}
  for (const [, items] of mealPlan(avoid).flat().filter(Boolean))
    for (const [id, g] of Object.entries(items)) grams[id] = (grams[id] || 0) + g * factor
  return Object.entries(grams).map(([id, g]) => {
    const f = FOODS[id]
    const amount = f.unit ? `${Math.ceil(g / f.unit[1])} ${f.unit[0]}s` : g >= 1000 ? `${(g / 1000).toFixed(1)} kg` : `${Math.ceil(g / 10) * 10} g`
    return { id, name: f.name, aisle: f.aisle, amount, buy: f.buy }
  })
}

export const week = (start, now = today()) => Math.max(1, Math.floor((Date.parse(now) - Date.parse(start)) / (7 * DAY)) + 1)

// Gets harder every week up to week 7.
export const workout = (w) => ({ rounds: w < 3 ? 2 : 3, work: 25 + 5 * Math.min(w, 7), rest: 20 })

export function streak(days, now = today()) {
  let n = 0
  const d = new Date(now + 'T12:00:00')
  if (!days[now]) d.setDate(d.getDate() - 1) // today still open
  while (days[d.toLocaleDateString('en-CA')]) { n++; d.setDate(d.getDate() - 1) }
  return n
}

// Last 7 days (today included): average kcal on the days anything was logged, and how many of those days were within the goal.
export function weekStats(log, goal, now = today()) {
  const from = new Date(Date.parse(now) - 6 * DAY).toISOString().slice(0, 10)
  const byDay = {}
  for (const e of log) if (e.date >= from && e.date <= now) byDay[e.date] = (byDay[e.date] || 0) + e.kcal
  const totals = Object.values(byDay)
  return { days: totals.length, avg: totals.length ? Math.round(totals.reduce((a, b) => a + b, 0) / totals.length) : 0, onTarget: totals.filter((t) => t <= goal).length }
}

// The foods logged most often, newest name wins, for one-tap re-adding.
export function recents(log, limit = 5) {
  const seen = new Map()
  for (const e of [...log].reverse()) if (!seen.has(e.name)) seen.set(e.name, e)
  return [...seen.values()].slice(0, limit)
}

export const MEALS = ['Breakfast', 'Lunch', 'Supper', 'Snack']
export const mealOf = (hour = new Date().getHours()) => (hour < 10 ? 'Breakfast' : hour < 15 ? 'Lunch' : hour < 20 ? 'Supper' : 'Snack')

// kg per week from the newest weigh-in and the one at least 7 days before it; null until there are two such weigh-ins.
export function weeklyRate(weights) {
  const last = weights.at(-1)
  const old = last && weights.findLast((w) => Date.parse(last.date) - Date.parse(w.date) >= 7 * DAY)
  return old ? ((last.kg - old.kg) / (Date.parse(last.date) - Date.parse(old.date))) * 7 * DAY : null
}

// A few lean protein foods and how much of each gives the missing protein.
export function proteinFix(need, skip = () => false) {
  if (need < 5) return []
  return Object.values(FOODS)
    .filter((f) => f.p >= 12 && f.kcal / f.p < 10 && !skip(f.name))
    .sort((a, b) => a.kcal / a.p - b.kcal / b.p)
    .slice(0, 3)
    .map((f) => `${Math.max(10, Math.round(((need / f.p) * 100) / 10) * 10)} g ${f.name.toLowerCase()}`)
}

const TIPS = ['Drink a glass of water before each meal. It helps you eat less.', 'Protein at every meal keeps hunger down and protects muscle.', 'Sleep under 7 hours makes hunger hormones rise. Protect your sleep.', 'Weigh at the same time, once or twice a week. Ignore day-to-day swings.', 'Cooking oil is 9 kcal a gram. Measure it, do not pour it.', 'Liquid calories are easy to forget. Log every drink.', 'A 10 minute walk after a meal helps your blood sugar.', 'Plan tomorrow\u2019s meals tonight. Planned days go better.', 'Eat slowly. It takes about 20 minutes to feel full.', 'One bad meal changes nothing. Just log the next one.', 'Keep the foods you trigger on out of the house.', 'Strength moves keep muscle while you lose fat.']
export const tipOf = (date = today()) => TIPS[Math.floor(Date.parse(date) / DAY) % TIPS.length]

// Longest run of consecutive days in a { 'YYYY-MM-DD': 1 } map.
export function bestStreak(days) {
  let best = 0, run = 0, prev = null
  for (const d of Object.keys(days).sort()) {
    run = prev && Date.parse(d) - Date.parse(prev) === DAY ? run + 1 : 1
    best = Math.max(best, run)
    prev = d
  }
  return best
}

const BREAKFAST = /oats|pancake|bread|omelette|toast|yoghurt, oats/i
const SNACK = /apple with|yoghurt cup|boiled eggs|frozen banana/i
export const mealType = (name) => (SNACK.test(name) ? 'Snack' : BREAKFAST.test(name) && !/sandwich/i.test(name) ? 'Breakfast' : 'Main')

// The dish that fits the calories left today with the most protein.
export const bestFit = (dishes, kcalLeft) =>
  dishes.filter((d) => nutrition(d.items).kcal <= kcalLeft).sort((a, b) => nutrition(b.items).p - nutrition(a.items).p)[0]
