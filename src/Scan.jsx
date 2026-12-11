import { useEffect, useRef, useState } from 'react'
import { BrowserMultiFormatReader } from '@zxing/browser'
import { FOODS } from './data.js'
import { today } from './calc.js'
import { lookup } from './lookup.js'
import { swap } from './swap.js'
import { guessFood } from './pantry.js'
import { addLog } from './Today.jsx'

function Camera({ onCode }) {
  const video = useRef(null)
  const [error, setError] = useState('')
  useEffect(() => {
    let controls, closed
    const reader = new BrowserMultiFormatReader()
    reader
      .decodeFromConstraints({ video: { facingMode: 'environment' } }, video.current, (result, _, c) => {
        if (result && !closed) { closed = true; c.stop(); onCode(result.getText()) }
      })
      .then((c) => { controls = c; if (closed) c.stop() })
      .catch(() => setError('Camera not available. Allow camera access, or type the number under the barcode.'))
    return () => { closed = true; controls?.stop() }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return error ? <p className="note">{error}</p> : <video ref={video} playsInline muted aria-label="Barcode camera" />
}

function Product({ code, found, data, update, onDone, offline }) {
  const [name, setName] = useState(found?.name || '')
  const [kcal, setKcal] = useState(found?.kcal ?? '')
  const [p, setP] = useState(found?.p ?? '')
  const [grams, setGrams] = useState(found?.serving || 100)
  const [price, setPrice] = useState('')
  const list = [...Object.entries(FOODS).map(([id, f]) => ({ id, name: f.name })), ...data.extra]
  const [pack, setPack] = useState(found?.pack || '')
  const [match, setMatch] = useState(null)
  const itemId = match ?? (guessFood(name) || data.extra.find((i) => i.name.toLowerCase() === name.toLowerCase())?.id || '')
  const stock = () => ({ id: crypto.randomUUID(), food: FOODS[itemId] ? itemId : '', name: name || `Barcode ${code}`, grams: Number(pack) || null })

  const remember = (d) => (kcal === '' ? d.products : { ...d.products, [code]: { name, kcal: Number(kcal), p: Number(p) || 0, serving: Number(grams) || 100, tags: found?.tags, pack: Number(pack) || '' } })

  const bought = () => {
    update((d) => ({
      products: remember(d),
      pantry: [stock(), ...d.pantry],
      bought: [{ id: crypto.randomUUID(), date: today(), code, name: name || `Barcode ${code}`, price: Number(price) || 0 }, ...d.bought],
      ticked: itemId ? { ...d.ticked, [itemId]: true } : d.ticked,
    }))
    onDone('Added to your shopping and your kitchen.')
  }

  const have = () => {
    update((d) => ({ products: remember(d), pantry: [stock(), ...d.pantry] }))
    onDone('Added to your kitchen. See the Cook tab.')
  }

  const ate = () => {
    update((d) => ({ products: remember(d) }))
    addLog(update, `${name}, ${grams} g`, (kcal * grams) / 100, ((Number(p) || 0) * grams) / 100)
    onDone('Added to today’s food.')
  }

  const canEat = name && kcal !== '' && grams > 0
  const better = swap({ name, tags: found?.tags, kcal, p })
  const listed = better && data.extra.some((i) => i.name === better.name)
  return (
    <section>
      <h2>{found ? found.name : 'New product'}</h2>
      {!found && <p className="note">{offline ? 'No signal. You can still mark it as bought, and scan again later for the nutrition.' : 'Not in the food database. Copy the values from the label.'}</p>}
      <label>Name<input value={name} onChange={(e) => setName(e.target.value)} /></label>
      <div className="row">
        <label>kcal per 100 g<input type="number" inputMode="decimal" min="0" max="900" value={kcal} onChange={(e) => setKcal(e.target.value)} /></label>
        <label>Protein per 100 g<input type="number" inputMode="decimal" min="0" max="100" value={p} onChange={(e) => setP(e.target.value)} /></label>
      </div>
      {better && (
        <div className="note" role="status">
          <b>Better for weight loss, and usually cheaper: {better.name}</b>
          <br />{better.kcal} kcal and {better.p} g protein per 100 g, against {Math.round(kcal)} kcal and {Number(p) || 0} g here.
          {listed
            ? <small>It is already on your shopping list.</small>
            : better.kcal > 0 && <button onClick={() => update((d) => ({ extra: [...d.extra, { id: crypto.randomUUID(), name: better.name, aisle: 'My extras', amount: '' }] }))}>Add to shopping list</button>}
        </div>
      )}
      <div className="row">
        <label>Price paid<input type="number" inputMode="decimal" min="0" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} /></label>
        <label>What food is it?<select value={itemId} onChange={(e) => setMatch(e.target.value)}>
          <option value="">Something else</option>
          {list.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
        </select></label>
      </div>
      <label>Amount in the pack (g or ml)<input type="number" inputMode="numeric" min="1" max="20000" value={pack} onChange={(e) => setPack(e.target.value)} /></label>
      <button onClick={have}>🏠 I have it at home</button>
      <button onClick={bought}>🛒 I bought it</button>
      <label>Grams eaten<input type="number" inputMode="numeric" min="1" max="3000" value={grams} onChange={(e) => setGrams(e.target.value)} /></label>
      <button onClick={ate} disabled={!canEat}>🍽 I ate it</button>
      <button className="plain" onClick={() => onDone('')}>Cancel</button>
    </section>
  )
}

export default function Scan({ data, update }) {
  const [camera, setCamera] = useState(false)
  const [manual, setManual] = useState('')
  const [item, setItem] = useState(null)
  const [status, setStatus] = useState('')

  const find = async (code) => {
    setCamera(false)
    setItem(null)
    if (data.products[code]) return setItem({ code, found: data.products[code] })
    setStatus('Looking it up…')
    try {
      setItem({ code, found: await lookup(code) })
    } catch {
      setItem({ code, found: null, offline: true })
    }
    setStatus('')
  }

  const done = (message) => { setItem(null); setStatus(message) }

  return (
    <>
      <h1>Scan food</h1>
      {status && <p className="note" role="status">{status}</p>}
      {item ? (
        <Product key={item.code} {...item} data={data} update={update} onDone={done} />
      ) : (
        <section>
          {camera ? <Camera onCode={find} /> : null}
          <button onClick={() => { setCamera(!camera); setStatus('') }}>{camera ? 'Stop camera' : '📷 Scan a barcode'}</button>
          <form className="row" onSubmit={(e) => { e.preventDefault(); find(manual); setManual('') }}>
            <input aria-label="Barcode number" inputMode="numeric" pattern="\d{6,14}" required placeholder="Or type the barcode" value={manual} onChange={(e) => setManual(e.target.value.trim())} />
            <button>Look up</button>
          </form>
          <p className="hint">Product data from Open Food Facts. Fresh veg and loose items: add them on the Today tab.</p>
        </section>
      )}
    </>
  )
}
