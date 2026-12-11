import { useState } from 'react'
import { FOODS } from './data.js'
import { today, nutrition, streak } from './calc.js'

export const addLog = (update, name, kcal, p) =>
  update((d) => ({ log: [...d.log, { id: crypto.randomUUID(), date: today(), name, kcal: Math.round(kcal), p: Math.round(p) }] }))

const HABITS = ['Logged everything I ate', 'Walked 30+ min / 8 000 steps', 'Protein at every meal', '2 litres of water', 'Slept 7+ hours']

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
  const [kg, setKg] = useState('')
  const date = today()
  const entries = data.log.filter((e) => e.date === date)
  const eaten = entries.reduce((t, e) => ({ kcal: t.kcal + e.kcal, p: t.p + e.p }), { kcal: 0, p: 0 })
  const done = data.habits[date] || {}
  const n = streak(data.days)

  const toggle = (h) =>
    update((d) => {
      const next = { ...d.habits[date], [h]: !d.habits[date]?.[h] }
      const days = { ...d.days }
      if (Object.values(next).filter(Boolean).length >= 3) days[date] = 1
      else delete days[date]
      return { habits: { ...d.habits, [date]: next }, days }
    })

  const addFood = (e) => {
    e.preventDefault()
    const v = nutrition({ [food]: Number(grams) })
    addLog(update, `${FOODS[food].name}, ${grams} g`, v.kcal, v.p)
  }

  const weigh = (e) => {
    e.preventDefault()
    update((d) => ({ weights: [...d.weights.filter((w) => w.date !== date), { date, kg: Number(kg) }] }))
    setKg('')
  }

  return (
    <>
      <h1>Today</h1>
      <section>
        <Bar label="Calories" value={eaten.kcal} max={goals.kcal} unit="kcal" over />
        <Bar label="Protein" value={eaten.p} max={goals.protein} unit="g" />
        {goals.isStalled && <p className="note">Weight has not moved in 2 weeks, so your target was lowered a little. Check you are logging oil, drinks and snacks.</p>}
      </section>

      <section>
        <h2>Daily habits {n > 0 && <small>🔥 {n} day streak</small>}</h2>
        {HABITS.map((h) => (
          <label key={h} className="check">
            <input type="checkbox" checked={!!done[h]} onChange={() => toggle(h)} /> {h}
          </label>
        ))}
        <p className="hint">3 or more ticks keeps your streak.</p>
      </section>

      <section>
        <h2>Food</h2>
        <form onSubmit={addFood} className="row">
          <select aria-label="Food" value={food} onChange={(e) => setFood(e.target.value)}>
            {Object.entries(FOODS).map(([id, f]) => <option key={id} value={id}>{f.name}</option>)}
          </select>
          <input aria-label="Grams" type="number" inputMode="numeric" min="1" max="3000" required value={grams} onChange={(e) => setGrams(e.target.value)} />
          <button>Add</button>
        </form>
        {entries.map((e) => (
          <div key={e.id} className="item">
            <span>{e.name}<small>{e.kcal} kcal · {e.p} g protein</small></span>
            <button className="plain" aria-label={`Remove ${e.name}`} onClick={() => update((d) => ({ log: d.log.filter((x) => x.id !== e.id) }))}>✕</button>
          </div>
        ))}
        {!entries.length && <p className="hint">Nothing logged yet. Scan a barcode or add a food.</p>}
      </section>

      <section>
        <h2>Weigh-in</h2>
        <p className="hint">Same time each morning, once or twice a week is enough.</p>
        <form onSubmit={weigh} className="row">
          <input aria-label="Weight in kg" type="number" inputMode="decimal" step="0.1" min="30" max="350" required placeholder={`${goals.kg} kg`} value={kg} onChange={(e) => setKg(e.target.value)} />
          <button>Save</button>
        </form>
      </section>
    </>
  )
}
