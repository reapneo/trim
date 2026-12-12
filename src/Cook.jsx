import { useState } from 'react'
import { FOODS } from './data.js'
import { RECIPES } from './recipes.js'
import { nutrition, today } from './calc.js'
import { missing, eatFromKitchen } from './pantry.js'
import { addLog } from './Today.jsx'
import { dress, stepsFor, choices, keeps, amount, ingredient, extraLine } from './avoid.js'
import { mealType } from './calc.js'
import { share } from './Shop.jsx'

export default function Cook({ data, update }) {
  const [food, setFood] = useState('eggs')
  const [grams, setGrams] = useState('')
  const [servings, setServings] = useState(1)
  const [useBy, setUseBy] = useState('')
  const [ready, setReady] = useState(false)
  const [q, setQ] = useState('')
  const [fast, setFast] = useState(0)
  const [lean, setLean] = useState(false)
  const [type, setType] = useState('')
  const [eaten, setEaten] = useState(1)
  const [surprise, setSurprise] = useState('')

  const add = (e) => {
    e.preventDefault()
    const g = grams === '' ? null : Number(grams) * (food === 'eggs' ? 55 : 1)
    update((d) => ({ pantry: [{ id: crypto.randomUUID(), food, name: FOODS[food].name, grams: g, useBy: useBy || undefined }, ...d.pantry] }))
    setGrams('')
    setUseBy('')
  }

  const recipes = RECIPES.filter((r) => keeps(r.items, data.avoid)).map((r) => ({ ...dress(r, data.avoid), type: mealType(r.name) })).map((r) => ({ ...r, need: missing(data.pantry, r.items, servings) })).filter((r) => r.name.toLowerCase().includes(q.toLowerCase()) && (!ready || !r.need.length) && (!fast || r.mins <= fast) && (!lean || nutrition(r.items).p >= 30) && (!type || r.type === type) && (!surprise || r.id === surprise)).sort((a, b) => data.favs.includes(b.id) - data.favs.includes(a.id) || a.need.length - b.need.length)

  const cooked = (r) => {
    const v = nutrition(r.items)
    addLog(update, r.name, v.kcal * eaten, v.p * eaten)
    update((d) => eatFromKitchen(d, r.items, servings))
    alert(`Logged ${eaten === 0.5 ? 'half a serving' : `${eaten} serving${eaten > 1 ? 's' : ''}`} for you and updated your kitchen.`)
  }

  const exclude = (entry) => {
    if (!entry || data.avoid.includes(entry)) return
    if (confirm(`Add “${entry}” to foods you don’t eat? You can remove it again on the Plan tab.`)) update((d) => ({ avoid: [...d.avoid, entry] }))
  }

  // missing foods go under their own aisle on the shopping list, with the amount needed
  const shop = (r) =>
    update((d) => {
      const extra = r.need.filter((f) => !d.extra.some((x) => x.name === FOODS[f].name))
      return { extra: [...d.extra, ...extra.map((f) => ({ id: crypto.randomUUID(), name: FOODS[f].name, aisle: FOODS[f].aisle, amount: amount(f, r.items[f] * servings) }))] }
    })

  const pick = () => {
    const pool = recipes.filter((r) => r.id !== surprise)
    setSurprise(pool.length ? pool[Math.floor(Math.random() * pool.length)].id : '')
  }

  return (
    <>
      <h1>Cook</h1>
      <section>
        <h2>In my kitchen</h2>
        <p className="hint">Scan barcodes on the Scan tab, or add fresh food here. Leave the amount empty if you are not sure.</p>
        <form className="row" onSubmit={add}>
          <select aria-label="Food" value={food} onChange={(e) => setFood(e.target.value)}>
            {Object.entries(FOODS).map(([id, f]) => <option key={id} value={id}>{f.name}</option>)}
          </select>
          <input aria-label={food === 'eggs' ? 'Number of eggs' : 'Grams'} type="number" inputMode="numeric" min="1" max="20000" placeholder={food === 'eggs' ? 'eggs' : 'g'} value={grams} onChange={(e) => setGrams(e.target.value)} />
          <button>Add</button>
        </form>
        <label>Use by (optional)<input type="date" value={useBy} onChange={(e) => setUseBy(e.target.value)} /></label>
        {[...data.pantry].sort((a, b) => (a.useBy || '9') .localeCompare(b.useBy || '9')).map((i) => (
          <div key={i.id} className="item">
            <span>{i.name}<small>{amount(i.food, i.grams)}{i.food ? '' : ' · not used in recipes'}{i.useBy && (i.useBy < today() ? ' · ⚠️ past its date' : (Date.parse(i.useBy) - Date.parse(today())) / 864e5 <= 3 ? ` · use soon (${i.useBy})` : ` · use by ${i.useBy}`)}</small></span>
            {i.food && <input className="mini" style={{ width: 76 }} type="number" inputMode="numeric" min="0" max="20000" aria-label={i.food === 'eggs' ? `Number of ${i.name}` : `Grams of ${i.name}`} placeholder={i.food === 'eggs' ? 'eggs' : 'g'} value={i.grams == null ? '' : i.food === 'eggs' ? Math.round(i.grams / 55) : i.grams} onChange={(e) => update((d) => ({ pantry: d.pantry.map((x) => (x.id === i.id ? { ...x, grams: e.target.value === '' ? null : Number(e.target.value) * (i.food === 'eggs' ? 55 : 1) } : x)) }))} />}
            <button className="plain" aria-label={`Remove ${i.name}`} onClick={() => update((d) => ({ pantry: d.pantry.filter((x) => x.id !== i.id) }))}>✕</button>
          </div>
        ))}
        {!data.pantry.length && <p className="hint">Nothing yet.</p>}
        {data.pantry.length > 1 && <button className="plain" onClick={() => confirm('Empty your whole kitchen list?') && update(() => ({ pantry: [] }))}>Clear my kitchen</button>}
      </section>

      <section>
        <h2>Weight loss recipes</h2>
        <p className="hint">Recipes you can make now come first. Every ingredient is listed with its amount.{data.avoid.length > 0 && ' Foods you don’t eat have been taken out and replaced.'}</p>
        <label>Servings to cook<select value={servings} onChange={(e) => setServings(+e.target.value)}>{[1, 2, 3, 4, 6].map((n) => <option key={n}>{n}</option>)}</select></label>
        <label>Meal<select value={type} onChange={(e) => setType(e.target.value)}><option value="">Any</option>{['Breakfast', 'Main', 'Snack'].map((t) => <option key={t}>{t}</option>)}</select></label>
        <button className="plain" onClick={pick}>🎲 Surprise me</button>{surprise && <button className="plain" onClick={() => setSurprise('')}>Show all</button>}
        <label className="check"><input type="checkbox" checked={ready} onChange={(e) => setReady(e.target.checked)} /> Only what I can make now</label>
        <label className="check"><input type="checkbox" checked={lean} onChange={(e) => setLean(e.target.checked)} /> High protein (30 g or more a serving)</label>
        <label>Longest cooking time<select value={fast} onChange={(e) => setFast(+e.target.value)}><option value={0}>Any</option><option value={15}>15 min</option><option value={30}>30 min</option></select></label>
        <label>Search recipes<input type="search" value={q} onChange={(e) => setQ(e.target.value)} /></label>
        {!recipes.length && <p className="hint">No recipes match.</p>}
        {recipes.map((r) => {
          const v = nutrition(r.items)
          return (
            <details key={r.id}>
              <summary><span>{data.favs.includes(r.id) && '★ '}{r.name}{r.changed && <small>Adjusted for your list</small>}<small>{r.need.length ? `Missing ${r.need.length}` : '✓ You have everything'} · {Math.round(v.kcal)} kcal · {Math.round(v.p)} g protein · {r.mins} min</small></span></summary>
              <ul>
                {Object.entries(r.items).map(([f, g]) => <li key={f}>{amount(f, g * servings)} {f === 'eggs' ? '' : ingredient(f)} {r.need.includes(f) ? '(missing)' : '✓'}</li>)}
                {r.extras.map((x) => <li key={x[2]}>{extraLine(x, servings)}</li>)}
              </ul>
              <ol>{(r.changed ? stepsFor(r.items, servings) : r.steps).map((s) => <li key={s}>{s}</li>)}</ol>
              <select aria-label={`Add a food from ${r.name} to foods I don’t eat`} value="" onChange={(e) => exclude(e.target.value)}>
                <option value="">🚫 I don’t eat…</option>
                {choices(r.items).map(([entry, text]) => <option key={entry} value={entry}>{text}</option>)}
              </select>
              <button className="plain" onClick={() => update((d) => ({ favs: d.favs.includes(r.id) ? d.favs.filter((n) => n !== r.id) : [...d.favs, r.id] }))}>{data.favs.includes(r.id) ? '★ Remove favourite' : '☆ Make favourite'}</button>
              <button className="plain" onClick={() => share(`${r.name} (${servings} serving${servings > 1 ? 's' : ''})\n${[...Object.entries(r.items).map(([f, g]) => `${amount(f, g * servings)}${f === 'eggs' ? '' : ` ${ingredient(f)}`}`), ...r.extras.map((x) => extraLine(x, servings))].map((l) => `• ${l}`).join('\n')}\n${(r.changed ? stepsFor(r.items, servings) : r.steps).map((s, n) => `${n + 1}. ${s}`).join('\n')}`)}>Share recipe</button>
              <label>How much did you eat?<select value={eaten} onChange={(e) => setEaten(+e.target.value)}><option value={0.5}>Half a serving</option><option value={1}>1 serving</option><option value={1.5}>1½ servings</option><option value={2}>2 servings</option></select></label>
              <button onClick={() => cooked(r)}>I cooked and ate it</button>
              {r.need.length > 0 && <button onClick={() => shop(r)}>Add missing to shopping list</button>}
            </details>
          )
        })}
      </section>
    </>
  )
}
