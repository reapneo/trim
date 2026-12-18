import { useState } from 'react'
import { today, portion, shoppingList } from './calc.js'
import { amount } from './avoid.js'
import { listCost } from './pantry.js'

export async function share(text) {
  try {
    if (navigator.share) await navigator.share({ text })
    else {
      await navigator.clipboard.writeText(text)
      alert('Copied. Paste it into a message.')
    }
  } catch { /* closed the share sheet */ }
}

export default function Shop({ data, update, goals }) {
  const [name, setName] = useState('')
  const items = [...shoppingList(portion(goals.kcal), data.avoid), ...data.extra]
  const aisles = [...new Set(items.map((i) => i.aisle))]
  const monday = new Date()
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7))
  const spent = data.bought.filter((b) => b.date >= monday.toLocaleDateString('en-CA')).reduce((t, b) => t + b.price, 0)

  const left = items.filter((i) => !data.ticked[i.id]).length
  const cost = listCost(items.filter((i) => !data.ticked[i.id]), data.bought)
  const atHome = (id) => {
    const have = data.pantry.filter((p) => p.food === id || (id === 'milk' && p.food === 'fullmilk'))
    if (!have.length) return ''
    return have.some((p) => p.grams == null) ? 'At home: some' : `At home: ${amount(id, have.reduce((t, p) => t + p.grams, 0))}`
  }

  const add = (e) => {
    e.preventDefault()
    update((d) => ({ extra: [...d.extra, { id: crypto.randomUUID(), name, aisle: 'My extras', amount: '' }] }))
    setName('')
  }

  return (
    <>
      <h1>Shopping list</h1>
      <p className="hint">Cheap foods for 7 days of your meal plan, one person. Works with no signal.</p>
      <p role="status"><b>{left ? `${left} of ${items.length} still to buy` : 'You have everything on the list 🎉'}</b></p>
      {cost.total > 0 && <p className="hint">About {cost.total.toFixed(2)} at the last prices you paid{data.budget > 0 && cost.unpriced.length * 4 <= left && (cost.total > data.budget ? `, over your ${data.budget} budget` : `, within your ${data.budget} budget`)}. {cost.unpriced.length} item{cost.unpriced.length === 1 ? ' has' : 's have'} no price yet: scan them and enter what you paid. One pack of each.</p>}
      {aisles.map((a) => (
        <section key={a}>
          <h2>{a}</h2>
          {items.filter((i) => i.aisle === a).sort((x, y) => !!data.ticked[x.id] - !!data.ticked[y.id]).map((i) => (
            <label key={i.id} className={data.ticked[i.id] ? 'check done' : 'check'}>
              <input type="checkbox" checked={!!data.ticked[i.id]} onChange={() => update((d) => ({ ticked: { ...d.ticked, [i.id]: !d.ticked[i.id] } }))} />
              <span>{i.name}{i.buy && <small style={{ display: 'block' }}>{i.buy}</small>}{atHome(i.id) && <small style={{ display: 'block' }}>{atHome(i.id)}</small>}</span>
              {data.extra.some((x) => x.id === i.id) ? <input className="mini" style={{ width: 80 }} aria-label={`Amount of ${i.name}`} placeholder="amount" value={i.amount} onChange={(e) => update((d) => ({ extra: d.extra.map((x) => (x.id === i.id ? { ...x, amount: e.target.value } : x)) }))} /> : <small>{i.amount}</small>}
              {data.extra.some((x) => x.id === i.id) && <button className="plain" aria-label={`Remove ${i.name}`} onClick={(e) => { e.preventDefault(); update((d) => ({ extra: d.extra.filter((x) => x.id !== i.id) })) }}>✕</button>}
            </label>
          ))}
        </section>
      ))}
      <form className="row" onSubmit={add}>
        <input aria-label="New item" placeholder="Add an item" required value={name} onChange={(e) => setName(e.target.value)} />
        <button>Add</button>
      </form>
      <div className="row">
        <button onClick={() => share(items.filter((i) => !data.ticked[i.id]).map((i) => `• ${i.name} ${i.amount}`).join('\n'))}>Share list</button>
        <button onClick={() => confirm('Untick everything for a new week?') && update(() => ({ ticked: {} }))}>New week</button>
      </div>

      <section>
        <h2>Scanned purchases</h2>
        <p>Spent this week: <b>{spent.toFixed(2)}</b>{data.budget !== '' && (spent > data.budget ? <> · <b>{(spent - data.budget).toFixed(2)} over budget</b></> : <> · {(data.budget - spent).toFixed(2)} left</>)}</p>
        {data.budget > 0 && <progress className="over" value={Math.min(spent, data.budget)} max={data.budget} />}
        <label>Weekly budget<input type="number" inputMode="decimal" min="0" step="1" placeholder="optional" value={data.budget} onChange={(e) => update(() => ({ budget: e.target.value === '' ? '' : Number(e.target.value) }))} /></label>
        {data.bought.slice(0, 50).map((b) => (
          <div key={b.id} className="item">
            <span>{b.name}<small>{b.date}{b.price ? ` · ${b.price.toFixed(2)}` : ''}{b.date === today() ? ' · today' : ''}</small></span>
            <button className="plain" aria-label={`Remove ${b.name}`} onClick={() => update((d) => ({ bought: d.bought.filter((x) => x.id !== b.id) }))}>✕</button>
          </div>
        ))}
        {!data.bought.length && <p className="hint">Scan items on the Scan tab and tap “I bought it”.</p>}
      </section>
    </>
  )
}
