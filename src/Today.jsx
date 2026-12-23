import { useEffect, useState } from 'react'
import { FOODS } from './data.js'
import { RECIPES } from './recipes.js'
import { saveBackup } from './store.js'
import { missing, eatFromKitchen } from './pantry.js'
import { dress, keeps, hits, mealPlan, alternatives, amount, ingredient, stepsFor, extrasFor, extraLine } from './avoid.js'
import { today, nutrition, streak, weekStats, recents, bestStreak, mealOf, MEALS, bestFit, weeklyRate, proteinFix, tipOf, portion, serving } from './calc.js'

export const addLog = (update, name, kcal, p, meal = mealOf()) =>
  update((d) => ({ log: [...d.log, { id: crypto.randomUUID(), date: today(), meal, name, kcal: Math.round(kcal), p: Math.round(p) }] }))

const HABITS = ['Logged everything I ate', 'Walked 30+ min / 8 000 steps', 'Protein at every meal', '2 litres of water', 'Slept 7+ hours']

// The date of a weekday (0 = Monday) in the current week
const dateOf = (day) => {
  const d = new Date(today() + 'T12:00:00')
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7) + day)
  return d.toLocaleDateString('en-CA')
}

// The meal plan for one weekday (0 = Monday), with amounts matched to the calorie target.
export function DayMeals({ data, update, goals, day }) {
  const factor = portion(goals.kcal)
  return mealPlan(data.avoid)[day].map((base, i) => {
    if (!base) return null
    const key = `${dateOf(day)}:${i}`
    const options = [base, ...alternatives(base[1], data.avoid).filter((o) => o[0] !== base[0])]
    const at = Math.max(0, options.findIndex((o) => o[0] === data.swaps[key]))
    const [name, items] = options[at]
    const { scaled, ...v } = serving(items, factor)
    const need = missing(data.pantry, scaled)
    const eaten = data.log.some((e) => e.date === today() && e.name === name)
    // a second tap takes the meal back out of the log; the kitchen stock is not put back, edit it on the Cook tab
    const ate = () => {
      if (eaten) return update((d) => ({ log: d.log.filter((e) => !(e.date === today() && e.name === name)) }))
      addLog(update, name, v.kcal, v.p)
      update((d) => eatFromKitchen(d, scaled))
    }
    const swap = () => update((d) => {
      const { [key]: _, ...rest } = d.swaps
      const next = options[(at + 1) % options.length]
      return { swaps: next === options[0] ? rest : { ...rest, [key]: next[0] } }
    })
    return (
      <div key={i + name}>
        <div className="item">
          <span>
            <b>{['Breakfast', 'Lunch', 'Supper', 'Snack'][i]}:</b> {name}
            <small>{Object.entries(scaled).map(([f, g]) => `${amount(f, g)}${f === 'eggs' ? '' : ` ${ingredient(f)}`}`).join(', ')}</small>
            <small>{Math.round(v.kcal)} kcal · {Math.round(v.p)} g protein</small>
            {data.pantry.length > 0 && !eaten && <small>{need.length ? `To get: ${need.map(ingredient).join(', ')}` : '✓ You have it all'}</small>}
          </span>
          <button onClick={ate}>{eaten ? '✓ Eaten (tap to undo)' : 'Ate it'}</button>
        </div>
        <details>
          <summary>How to make it</summary>
          {extrasFor(scaled).map((x) => <p key={x[2]} className="hint">Also: {extraLine(x)}</p>)}
          <ol>{stepsFor(scaled).map((s) => <li key={s}>{s}</li>)}</ol>
        </details>
        {!eaten && options.length > 1 && <button className="plain" onClick={swap}>🔄 Not this one: show another</button>}
      </div>
    )
  })
}

function useOnline() {
  const [on, setOn] = useState(navigator.onLine)
  useEffect(() => {
    const f = () => setOn(navigator.onLine)
    addEventListener('online', f)
    addEventListener('offline', f)
    return () => { removeEventListener('online', f); removeEventListener('offline', f) }
  }, [])
  return on
}

function Bar({ label, value, max, unit, over }) {
  return (
    <label className="bar">
      <span>
        {label} <b>{Math.round(value)}</b> / {max} {unit}
      </span>
      <progress className={over && value > max ? 'over' : ''} value={value} max={max} />
    </label>
  )
}

export default function Today({ data, update, goals }) {
  const [food, setFood] = useState('eggs')
  const [grams, setGrams] = useState(100)
  const [eggs, setEggs] = useState(2)
  const [kg, setKg] = useState('')
  const [cm, setCm] = useState('')
  const [quick, setQuick] = useState('')
  const [quickP, setQuickP] = useState('')
  const [meal, setMeal] = useState(mealOf())
  const date = today()
  const entries = data.log.filter((e) => e.date === date)
  const eaten = entries.reduce((t, e) => ({ kcal: t.kcal + e.kcal, p: t.p + e.p }), { kcal: 0, p: 0 })
  const done = data.habits[date] || {}
  const n = streak(data.days)
  const best = bestStreak(data.days)
  const lastWeigh = data.weights.at(-1)
  const lost = data.weights.length > 1 ? data.weights[0].kg - lastWeigh.kg : 0
  const burned = data.burn[date] || 0
  const left = goals.kcal - eaten.kcal
  const walked = data.walk[date] || 0
  const milestone = [20, 15, 10, 5, 2, 1].find((m) => lost >= m)
  const week = weekStats(data.log, goals.kcal)
  const goalGlasses = Math.min(10, Math.max(6, Math.round((goals.kg * 0.035) / 0.25)))
  const glasses = data.water[date] || 0
  const rate = weeklyRate(data.weights)
  const fix = proteinFix(goals.protein - eaten.p, (name) => hits(name, data.avoid).length > 0)
  const online = useOnline()
  const weighDue = !lastWeigh || (Date.parse(date) - Date.parse(lastWeigh.date)) / 864e5 >= 7
  const yesterday = new Date(Date.parse(date) - 864e5).toISOString().slice(0, 10)
  const yEntries = data.log.filter((e) => e.date === yesterday)
  const waistNow = data.waist.at(-1)
  const waistChange = data.waist.length > 1 ? waistNow.cm - data.waist[0].cm : 0

  const toggle = (h) =>
    update((d) => {
      const next = { ...d.habits[date], [h]: !d.habits[date]?.[h] }
      const days = { ...d.days }
      if (Object.values(next).filter(Boolean).length >= 3) days[date] = 1
      else delete days[date]
      return { habits: { ...d.habits, [date]: next }, days }
    })

  const weekday = (new Date().getDay() + 6) % 7
  const soak = mealPlan(data.avoid)[(weekday + 1) % 7].reduce((t, m) => t + (m?.[1].beans || 0), 0) * portion(goals.kcal)
  const expiring = data.pantry.filter((i) => i.useBy && (Date.parse(i.useBy) - Date.parse(date)) / 864e5 <= 3)

  const dishes = RECIPES.filter((r) => keeps(r.items, data.avoid)).map((r) => dress(r, data.avoid))
  const fits = left >= 100 ? bestFit(dishes, left) : null
  const dish = dishes.find((d) => d.id === food)

  const addFood = (e) => {
    e.preventDefault()
    const g = food === 'eggs' ? Number(eggs) * 55 : Number(grams)
    const v = nutrition(dish ? dish.items : { [food]: g })
    addLog(update, dish ? dish.name : food === 'eggs' ? amount(food, g) : `${FOODS[food].name}, ${g} g`, v.kcal, v.p, meal)
  }

  const weigh = (e) => {
    e.preventDefault()
    if (lastWeigh && Math.abs(Number(kg) - lastWeigh.kg) > 3 && !confirm(`That is ${Math.abs(Number(kg) - lastWeigh.kg).toFixed(1)} kg different from your last weigh-in. Save it anyway?`)) return
    update((d) => ({ weights: [...d.weights.filter((w) => w.date !== date), { date, kg: Number(kg) }] }))
    setKg('')
  }

  return (
    <>
      <h1>Today</h1>
      {!online && <p className="note" role="status">Offline. Your list, recipes and South African barcodes still work.</p>}
      <p className="hint">💡 {tipOf()}</p>
      <section>
        <Bar label="Calories" value={eaten.kcal} max={goals.kcal} unit="kcal" over />
        <Bar label="Protein" value={eaten.p} max={goals.protein} unit="g" />
        {burned > 0 && <p className="hint">⌚ Watch says you burned about {Math.round(burned)} kcal in activities today. Your target already includes normal activity, so do not eat these back.</p>}
        <p className="hint">{left >= 0 ? `${Math.round(left)} kcal left today` : `${Math.round(-left)} kcal over today`}</p>
        <p className="hint">{week.days ? `Last 7 days: ${week.avg} kcal a day, within your goal on ${week.onTarget} of ${week.days} days logged.` : 'Log your food to see your 7-day average.'}</p>
        {eaten.kcal > 0 && fix.length > 0 && <p className="hint">{Math.round(goals.protein - eaten.p)} g protein to go. For example {fix.join(', or ')}.</p>}
        {rate !== null && <p className="hint">Trend: {rate <= 0 ? 'down' : 'up'} {Math.abs(rate).toFixed(1)} kg a week.</p>}
        {fits && entries.length > 0 && <p className="hint">Fits what is left: {fits.name} ({Math.round(nutrition(fits.items).kcal)} kcal, {Math.round(nutrition(fits.items).p)} g protein). See Cook.</p>}
        {goals.isStalled && <p className="note">Weight has not moved in 2 weeks, so your target was lowered a little. Check you are logging oil, drinks and snacks.</p>}
      </section>

      <section>
        <h2>What to eat today</h2>
        {expiring.length > 0 && <p className="note">Use soon or check the date: {expiring.map((i) => `${i.name} (${i.useBy})`).join(', ')}.</p>}
        <DayMeals data={data} update={update} goals={goals} day={weekday} />
        {soak > 0 && <p className="note">Tonight: soak {Math.round(soak / 5) * 5} g dry beans for tomorrow.</p>}
        <p className="hint">These four are your whole day. Water, black coffee and tea are free.</p>
      </section>

      <section>
        <h2>Daily habits {n > 0 && <small>🔥 {n} day streak{best > n && ` · best ${best}`}</small>}</h2>
        {HABITS.map((h) => (
          <label key={h} className="check">
            <input type="checkbox" checked={!!done[h]} onChange={() => toggle(h)} /> {h}
          </label>
        ))}
        {milestone && <p className="note">🎉 {milestone} kg down since you started. Keep going.</p>}
        <p>{done.workout ? '✅ Workout done today' : '💪 Workout not done yet. Open the Move tab.'}</p>
        <p className="hint">3 or more ticks keeps your streak.</p>
      </section>

      <section>
        <h2>Water <small>{glasses} of {goalGlasses} glasses</small></h2>
        <progress value={glasses} max={goalGlasses} />
        <div className="row">
          <button onClick={() => update((d) => ({ water: { ...d.water, [date]: (d.water[date] || 0) + 1 } }))}>+ Glass</button>
          <button className="plain" disabled={!glasses} onClick={() => update((d) => ({ water: { ...d.water, [date]: Math.max(0, (d.water[date] || 0) - 1) } }))}>Undo</button>
        </div>
      </section>

      <section>
        <h2>Food</h2>
        <label>Meal<select value={meal} onChange={(e) => setMeal(e.target.value)}>{MEALS.map((m) => <option key={m}>{m}</option>)}</select></label>
        <form onSubmit={addFood} className="row">
          <select aria-label="Food" value={food} onChange={(e) => setFood(e.target.value)}>
            <optgroup label="Foods">{Object.entries(FOODS).map(([id, f]) => <option key={id} value={id}>{f.name}</option>)}</optgroup>
            <optgroup label="Recipes (1 serving)">{dishes.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</optgroup>
          </select>
          {food === 'eggs' ? <input aria-label="Number of eggs" type="number" inputMode="numeric" min="1" max="20" required placeholder="eggs" value={eggs} onChange={(e) => setEggs(e.target.value)} />
          : !dish && <input aria-label="Grams" type="number" inputMode="numeric" min="1" max="3000" required value={grams} onChange={(e) => setGrams(e.target.value)} />}
          <button>Add</button>
        </form>
        <form className="row" onSubmit={(e) => { e.preventDefault(); addLog(update, 'Quick add', Number(quick), Number(quickP) || 0, meal); setQuick(''); setQuickP('') }}>
          <input aria-label="Calories to add" type="number" inputMode="numeric" min="1" max="5000" required placeholder="kcal, e.g. 250" value={quick} onChange={(e) => setQuick(e.target.value)} />
          <input aria-label="Protein to add in grams" type="number" inputMode="numeric" min="0" max="300" placeholder="protein g" value={quickP} onChange={(e) => setQuickP(e.target.value)} />
          <button>Quick add</button>
        </form>
        {!entries.length && yEntries.length > 0 && <button onClick={() => yEntries.forEach((e) => addLog(update, e.name, e.kcal, e.p, e.meal))}>Copy yesterday’s food</button>}
        {recents(data.log).length > 0 && <p className="hint">Eat again:</p>}
        {recents(data.log).map((r) => <button key={r.name} className="plain" onClick={() => addLog(update, r.name, r.kcal, r.p)}>+ {r.name} ({r.kcal} kcal)</button>)}
        {[...MEALS, 'Earlier'].map((m) => {
          const rows = entries.filter((e) => (e.meal || 'Earlier') === m)
          return rows.length > 0 && (
            <div key={m}>
              <h3>{m} <small>{rows.reduce((t, e) => t + e.kcal, 0)} kcal</small></h3>
              {rows.map((e) => (
                <div key={e.id} className="item">
                  <span>{e.name}<small>{e.kcal} kcal · {e.p} g protein</small></span>
                  <select className="mini" aria-label={`Meal for ${e.name}`} value={e.meal || ''} onChange={(ev) => update((d) => ({ log: d.log.map((x) => (x.id === e.id ? { ...x, meal: ev.target.value } : x)) }))}>
                    {!e.meal && <option value="">Earlier</option>}
                    {MEALS.map((m) => <option key={m}>{m}</option>)}
                  </select>
                  <button className="plain" aria-label={`Halve ${e.name}`} onClick={() => update((d) => ({ log: d.log.map((x) => (x.id === e.id ? { ...x, kcal: Math.round(x.kcal / 2), p: Math.round(x.p / 2) } : x)) }))}>½</button>
                  <button className="plain" aria-label={`Double ${e.name}`} onClick={() => update((d) => ({ log: d.log.map((x) => (x.id === e.id ? { ...x, kcal: x.kcal * 2, p: x.p * 2 } : x)) }))}>×2</button>
                  <button className="plain" aria-label={`Remove ${e.name}`} onClick={() => update((d) => ({ log: d.log.filter((x) => x.id !== e.id) }))}>✕</button>
                </div>
              ))}
            </div>
          )
        })}
        {!entries.length && <p className="hint">Nothing logged yet. Scan a barcode or add a food.</p>}
      </section>

      <section>
        <h2>Weigh-in</h2>
        {weighDue && <p className="note">Weigh-in due: it has been a week or more.</p>}
        {lost > 0 && <p>Lost so far: <b>{lost.toFixed(1)} kg</b></p>}
        <p className="hint">Same time each morning, once or twice a week is enough.</p>
        <form onSubmit={weigh} className="row">
          <input aria-label="Weight in kg" type="number" inputMode="decimal" step="0.1" min="30" max="350" required placeholder={`${goals.kg} kg`} value={kg} onChange={(e) => setKg(e.target.value)} />
          <button>Save</button>
        </form>
        {lastWeigh?.date === date && (!data.lastBackup || (Date.parse(date) - Date.parse(data.lastBackup)) / 864e5 >= 7) && data.log.length > 0 && <p className="note">Keep your progress safe: it lives only on this phone. <button onClick={() => saveBackup(data, update)}>Save a backup</button></p>}
        {data.weights.length > 1 && data.weights.slice(-5).reverse().map((w) => (
          <div key={w.date} className="item">
            <span>{w.date}<small>{w.kg} kg</small></span>
            <button className="plain" aria-label={`Remove weigh-in ${w.date}`} onClick={() => update((d) => ({ weights: d.weights.filter((x) => x.date !== w.date) }))}>✕</button>
          </div>
        ))}
      </section>
      <details>
        <summary>Walking, a note for today, waist</summary>
      <section>
        <h2>Walking <small>{walked} min today</small></h2>
        <div className="row">
          {[10, 20, 30].map((m) => <button key={m} onClick={() => update((d) => ({ walk: { ...d.walk, [date]: (d.walk[date] || 0) + m } }))}>+{m} min</button>)}
          <button className="plain" disabled={!walked} onClick={() => update((d) => ({ walk: { ...d.walk, [date]: 0 } }))}>Reset</button>
        </div>
      </section>

      <section>
        <h2>Note for today</h2>
        <input aria-label="Note for today" placeholder="How did today go? Cravings, sleep, mood…" value={data.notes[date] || ''} onChange={(e) => update((d) => ({ notes: { ...d.notes, [date]: e.target.value } }))} />
      </section>
      <section>
        <h2>Waist</h2>
        {waistNow && <p>Now <b>{waistNow.cm} cm</b>{waistChange !== 0 && <> ({waistChange < 0 ? '' : '+'}{waistChange.toFixed(1)} cm since the start)</>}</p>}
        <p className="hint">Measure at your belly button, once a week. It shows belly fat loss even when the scale stalls.</p>
        <form className="row" onSubmit={(e) => { e.preventDefault(); update((d) => ({ waist: [...d.waist.filter((w) => w.date !== date), { date, cm: Number(cm) }] })); setCm('') }}>
          <input aria-label="Waist in cm" type="number" inputMode="decimal" step="0.1" min="40" max="250" required placeholder="cm" value={cm} onChange={(e) => setCm(e.target.value)} />
          <button>Save</button>
        </form>
      </section>
      </details>
    </>
  )
}
