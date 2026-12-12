import { useEffect, useState } from 'react'
import { GROUPS, mealPlan, hits, replacement, label } from './avoid.js'
import { FOODS } from './data.js'
import { today, nutrition, portion, week, weekStats, weeklyRate } from './calc.js'
import { EMPTY, isBackup } from './store.js'
import { parseGarmin } from './garmin.js'
import { addLog } from './Today.jsx'
import { share } from './Shop.jsx'

const yearsAgo = (n) => `${today().slice(0, 4) - n}${today().slice(4)}`

export function ProfileForm({ data, update, onSaved }) {
  const [f, setF] = useState(data.profile || { sex: 'female', dob: '', height: '', weight: '', goal: '', pregnant: false })
  const field = (key, label, min, max) => (
    <label>
      {label}
      <input type="number" inputMode="decimal" step="0.1" min={min} max={max} required value={f[key]} onChange={(e) => setF({ ...f, [key]: e.target.value })} />
    </label>
  )
  const save = (e) => {
    e.preventDefault()
    const { age, ...rest } = f // replaced by dob
    const profile = { ...rest, height: +f.height, weight: +f.weight, goal: +f.goal }
    update((d) => ({
      profile,
      start: d.start || today(),
      weights: d.weights.length ? d.weights : [{ date: today(), kg: profile.weight }],
    }))
    onSaved?.()
  }
  return (
    <form onSubmit={save}>
      <label>Sex<select value={f.sex} onChange={(e) => setF({ ...f, sex: e.target.value })}><option value="female">Female</option><option value="male">Male</option></select></label>
      <label>Date of birth<input type="date" required min={yearsAgo(100)} max={yearsAgo(13)} value={f.dob || ''} onChange={(e) => setF({ ...f, dob: e.target.value })} /></label>
      {field('height', 'Height (cm)', 120, 230)}
      {field('weight', 'Weight (kg)', 30, 350)}
      {field('goal', 'Goal weight (kg)', 30, 300)}
      <label className="check"><input type="checkbox" checked={f.pregnant} onChange={(e) => setF({ ...f, pregnant: e.target.checked })} /> Pregnant or breastfeeding</label>
      <button>Save</button>
    </form>
  )
}

function Chart({ weights, goal }) {
  if (weights.length < 2) return <p className="hint">Your chart appears after the second weigh-in.</p>
  const kgs = [...weights.map((w) => w.kg), goal]
  const lo = Math.min(...kgs) - 1
  const hi = Math.max(...kgs) + 1
  const t0 = Date.parse(weights[0].date)
  const span = Date.parse(weights.at(-1).date) - t0 || 1
  const y = (kg) => 100 - ((kg - lo) / (hi - lo)) * 100
  const points = weights.map((w) => `${((Date.parse(w.date) - t0) / span) * 300},${y(w.kg)}`).join(' ')
  return (
    <svg viewBox="-4 -4 308 108" role="img" aria-label={`Weight from ${weights[0].kg} kg to ${weights.at(-1).kg} kg, goal ${goal} kg`}>
      <line x1="0" x2="300" y1={y(goal)} y2={y(goal)} stroke="currentColor" strokeDasharray="4" opacity="0.4" />
      <polyline points={points} fill="none" stroke="var(--accent)" strokeWidth="3" />
    </svg>
  )
}

function Avoid({ data, update }) {
  const [word, setWord] = useState('')
  const toggle = (a) => update((d) => ({ avoid: d.avoid.includes(a) ? d.avoid.filter((x) => x !== a) : [...d.avoid, a] }))
  const add = (e) => {
    e.preventDefault()
    const a = word.trim().toLowerCase()
    if (a && !data.avoid.includes(a)) toggle(a)
    setWord('')
  }
  return (
    <section>
      <h2>Foods I don’t eat</h2>
      <p className="hint">Left out of your meals, shopping list and recipes, and flagged when you scan. For allergies, still read every label.</p>
      {Object.keys(GROUPS).map((g) => (
        <label key={g} className="check"><input type="checkbox" checked={data.avoid.includes(g)} onChange={() => toggle(g)} /> {g}</label>
      ))}
      {data.avoid.filter((a) => !Object.hasOwn(GROUPS, a)).map((a) => (
        <div key={a} className="item">
          <span>{a}</span>
          <button className="plain" aria-label={`Remove ${a}`} onClick={() => toggle(a)}>✕</button>
        </div>
      ))}
      {Object.entries(FOODS).filter(([, f]) => hits(f.name, data.avoid).length).map(([id, f]) => {
        const to = replacement(id, data.avoid)
        return <p key={id}><s>{f.name}</s> → <b>{to ? FOODS[to].name : id === 'milk' ? 'water' : 'leave it out'}</b></p>
      })}
      <form className="row" onSubmit={add}>
        <input aria-label="Another food I don’t eat" placeholder="Another food, e.g. spinach" maxLength="40" value={word} onChange={(e) => setWord(e.target.value)} />
        <button>Add</button>
      </form>
    </section>
  )
}

export default function Plan({ data, update, goals }) {
  const [editing, setEditing] = useState(false)
  const [install, setInstall] = useState(null)
  useEffect(() => {
    const f = (e) => { e.preventDefault(); setInstall(e) }
    addEventListener('beforeinstallprompt', f)
    return () => removeEventListener('beforeinstallprompt', f)
  }, [])
  const [day, setDay] = useState((new Date().getDay() + 6) % 7)
  const factor = portion(goals.kcal)
  const lost = data.weights[0].kg - goals.kg
  const since = new Date(Date.now() - 7 * 864e5).toLocaleDateString('en-CA')

  const checkIn = () => {
    const logged = new Set(data.log.filter((e) => e.date > since).map((e) => e.date)).size
    const workouts = Object.keys(data.habits).filter((d) => d > since && data.habits[d].workout).length
    share(`My week ${week(data.start)} check-in: weight ${goals.kg} kg (${lost >= 0 ? 'down' : 'up'} ${Math.abs(lost).toFixed(1)} kg so far), food logged ${logged}/7 days, workouts ${workouts}/4${data.waist.length > 1 ? `, waist ${data.waist.at(-1).cm} cm (${(data.waist.at(-1).cm - data.waist[0].cm).toFixed(1)} cm since the start)` : ''}. Ask me how it went!`)
  }

  const exportData = () => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }))
    a.download = `trim-backup-${today()}.json`
    a.click()
    URL.revokeObjectURL(a.href)
    update(() => ({ lastBackup: today() }))
  }

  const exportFood = () => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob(['date,food,kcal,protein_g\n' + data.log.map((e) => `${e.date},"${e.name.replace(/"/g, '')}",${e.kcal},${e.p}`).join('\n')], { type: 'text/csv' }))
    a.download = `trim-food-${today()}.csv`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  const importGarmin = async (e) => {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file) return
    const days = parseGarmin(await file.text())
    if (!days || !Object.keys(days).length) return alert('No activities with calories found. Use the CSV from Garmin Connect, Activities, Export CSV.')
    update((d) => ({ burn: { ...d.burn, ...days } }))
    alert(`Imported ${Object.keys(days).length} days of activity.`)
  }

  const importData = async (e) => {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file) return
    let d
    try { d = JSON.parse(await file.text()) } catch { d = null }
    if (!isBackup(d)) return alert('That is not a Trim backup file.')
    if (confirm('Replace everything on this phone with the backup?')) update(() => ({ ...EMPTY, ...d }))
  }

  return (
    <>
      <h1>My plan</h1>
      {!data.profile.dob && <p className="note">Add your date of birth under Settings, “Edit my details”, so your age stays up to date.</p>}
      <section>
        <p><b>{goals.kcal}</b> kcal and <b>{goals.protein}</b> g protein a day.</p>
        {goals.losing
          ? <p>About {goals.perWeek.toFixed(1)} kg a week, roughly {goals.weeks} weeks (about {new Date(Date.now() + goals.weeks * 7 * 864e5).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}) to {goals.safeGoal} kg, eating about {Math.round((goals.perWeek * 7700) / 7)} kcal a day less than you burn. The first week often drops more (water).</p>
          : <p>No calorie cut: you are at your goal, under 18, or pregnant/breastfeeding.</p>}
        <p className="hint">BMI {(goals.kg / (data.profile.height / 100) ** 2).toFixed(1)} (18.5 to 24.9 is the healthy range for most adults).</p>
        {goals.goalRaised && <p className="note">Your goal was below a healthy weight for your height, so {goals.safeGoal} kg is used.</p>}
        <Chart weights={data.weights} goal={goals.safeGoal} />
        <button onClick={checkIn}>Send weekly check-in to a buddy</button>
        <p className="hint">Having someone who sees your progress and replies is the strongest booster found in app studies.</p>
      </section>

      <section>
        <h2>This week</h2>
        {(() => {
          const w = weekStats(data.log, goals.kcal)
          const r = weeklyRate(data.weights)
          const water = Object.entries(data.water).filter(([d, n]) => d > since && n >= 6).length
          const walk = Object.entries(data.walk).filter(([d]) => d > since).reduce((t, [, m]) => t + m, 0)
          return (
            <>
              <p>Weight: {r === null ? 'weigh in again to see your trend' : `${r <= 0 ? 'down' : 'up'} ${Math.abs(r).toFixed(1)} kg a week`}</p>
              <p>Food: {w.days} days logged, average {w.avg} kcal, within goal {w.onTarget} days</p>
              <p>Workouts: {Object.keys(data.habits).filter((d) => d > since && data.habits[d].workout).length} · Walking: {walk} min · Water goal: {water} days</p>
            </>
          )
        })()}
      </section>

      <section>
        <h2>Cheap meal plan</h2>
        <label>Day<select value={day} onChange={(e) => setDay(+e.target.value)}>
          {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map((d, i) => <option key={d} value={i}>{d}</option>)}
        </select></label>
        {mealPlan(data.avoid)[day].map((meal, i) => {
          if (!meal) return null
          const [name, items] = meal
          const v = nutrition(items)
          return (
            <div key={i + name} className="item">
              <span>
                <b>{['Breakfast', 'Lunch', 'Supper', 'Snack'][i]}:</b> {name}
                <small>{Object.entries(items).map(([id, g]) => `${id === 'pb' ? 'peanut butter' : id} ${Math.round(g * factor)} g`).join(', ')}</small>
                <small>{Math.round(v.kcal * factor)} kcal · {Math.round(v.p * factor)} g protein</small>
              </span>
              <button onClick={() => addLog(update, name, v.kcal * factor, v.p * factor)}>{data.log.some((e) => e.date === today() && e.name === name) ? '✓ Eaten' : 'Ate it'}</button>
            </div>
          )
        })}
      </section>

      <Avoid data={data} update={update} />

      <section>
        <h2>Settings</h2>
        {editing ? <ProfileForm data={data} update={update} onSaved={() => setEditing(false)} /> : <button onClick={() => setEditing(true)}>Edit my details</button>}
        {(!data.lastBackup || Date.parse(today()) - Date.parse(data.lastBackup) > 30 * 864e5) && <p className="note">Your data lives only on this phone. Save a backup now and then.</p>}
        <button onClick={exportData}>Save a backup</button>
        <button onClick={exportFood}>Download my food log (CSV)</button>
        {install && <button onClick={() => install.prompt()}>📲 Install the app</button>}
        <label>Garmin watch: import activities<input type="file" accept=".csv,text/csv" onChange={importGarmin} /></label>
        <p className="hint">On connect.garmin.com open Activities, scroll to load them, then Export CSV. Your watch syncs to Garmin Connect first.</p>
        <label>Restore a backup<input type="file" accept="application/json,.json" onChange={importData} /></label>
        <button className="plain" onClick={() => confirm('Erase ALL your data on this phone? Save a backup first.') && confirm('Really erase everything? This cannot be undone.') && update(() => ({ ...EMPTY }))}>Erase everything on this phone</button>
        <p className="hint">Install: on iPhone open in Safari, Share, “Add to Home Screen”. On Android open in Chrome, menu, “Install app”.</p>
      </section>
    </>
  )
}
