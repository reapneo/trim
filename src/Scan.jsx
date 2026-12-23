import { useEffect, useRef, useState } from 'react'
import { BrowserMultiFormatReader } from '@zxing/browser'
import { DecodeHintType, BarcodeFormat } from '@zxing/library'
import { FOODS } from './data.js'
import { today, shoppingList } from './calc.js'
import { lookup, search, cacheKey, inStore, validBarcode } from './lookup.js'
import { saProducts, find as findSaved, searchList, sameMaker, estimate } from './offline.js'
import { swap, rate, healthier, staple } from './swap.js'
import { guessFood, tickFor } from './pantry.js'
import { addLog } from './Today.jsx'
import { hits, replacement, amount } from './avoid.js'
import { parseLabel } from './label.js'
import { readLabel } from './ocr.js'

// Only food barcodes: looking for every kind of code took about six times longer per camera frame.
const HINTS = new Map([[DecodeHintType.TRY_HARDER, true], [DecodeHintType.POSSIBLE_FORMATS, [BarcodeFormat.EAN_13, BarcodeFormat.EAN_8, BarcodeFormat.UPC_A, BarcodeFormat.UPC_E]]])
const newReader = () => new BrowserMultiFormatReader(HINTS, { delayBetweenScanAttempts: 80 })
const VIDEO = { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 }, advanced: [{ focusMode: 'continuous' }] }

// Android's built-in reader is much better than the JavaScript one; iPhones do not have it.
async function nativeDetector() {
  if (!('BarcodeDetector' in window)) return null
  const formats = ['ean_13', 'ean_8', 'upc_a', 'upc_e']
  const supported = await window.BarcodeDetector.getSupportedFormats().catch(() => [])
  return supported.includes('ean_13') ? new window.BarcodeDetector({ formats: formats.filter((f) => supported.includes(f)) }) : null
}

// Calls onCode once for the first barcode seen. Returns the same { stop } shape as the zxing reader.
async function watch(video, onCode) {
  const detector = await nativeDetector()
  if (!detector) return newReader().decodeFromConstraints({ video: VIDEO }, video, (result, _, c) => { if (result) { c.stop(); onCode(result.getText()) } })
  const stream = await navigator.mediaDevices.getUserMedia({ video: VIDEO })
  let stopped = false
  const stop = () => { stopped = true; stream.getTracks().forEach((t) => t.stop()) }
  video.srcObject = stream
  await video.play().catch(() => {})
  const tick = async () => {
    if (stopped) return
    const [hit] = await detector.detect(video).catch(() => [])
    if (stopped) return
    if (hit) { stop(); onCode(hit.rawValue) } else setTimeout(tick, 100)
  }
  tick()
  return { stop }
}

async function readPhoto(file) {
  const bitmap = await createImageBitmap(file)
  const detector = await nativeDetector()
  const [hit] = detector ? await detector.detect(bitmap).catch(() => []) : []
  if (hit) return hit.rawValue
  // a barcode that fails at one size often reads at another
  let error
  for (const size of [1600, 1000, 2400]) {
    const scale = Math.min(1, size / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = bitmap.width * scale
    canvas.height = bitmap.height * scale
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    try { return newReader().decodeFromCanvas(canvas).getText() } catch (e) { error = e }
  }
  throw error
}

function Camera({ onCode }) {
  const video = useRef(null)
  const [error, setError] = useState('')
  const [track, setTrack] = useState(null)
  const [zoom, setZoom] = useState(null)
  const [light, setLight] = useState(false)
  const caps = track?.getCapabilities?.() || {}
  // zooming lets the item stay further away: sharper focus and less bend on round tins and bottles
  const tune = (constraint) => track.applyConstraints({ advanced: [constraint] }).catch(() => {})
  useEffect(() => {
    let lock
    navigator.wakeLock?.request('screen').then((l) => (lock = l)).catch(() => {})
    return () => lock?.release()
  }, [])

  useEffect(() => {
    let controls, closed
    watch(video.current, (code) => { if (!closed) { closed = true; navigator.vibrate?.(100); onCode(code) } })
      .then((c) => {
        controls = c
        if (closed) return c.stop()
        const t = video.current.srcObject?.getVideoTracks()[0]
        const range = t?.getCapabilities?.().zoom
        if (range) setZoom(t.getSettings().zoom ?? range.min) // the slider starts unzoomed
        setTrack(t)
      })
      .catch(() => setError('Camera not available. Allow camera access, or type the number under the barcode.'))
    return () => { closed = true; controls?.stop() }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  if (error) return <p className="note">{error}</p>
  return (
    <>
      <video ref={video} playsInline muted aria-label="Barcode camera" />
      {zoom !== null && <label>Zoom<input type="range" min={caps.zoom.min} max={Math.min(5, caps.zoom.max)} step="0.1" value={zoom} onChange={(e) => { setZoom(+e.target.value); tune({ zoom: +e.target.value }) }} /></label>}
      {caps.torch && <button onClick={() => { setLight(!light); tune({ torch: !light }) }}>{light ? 'Light off' : '🔦 Light on'}</button>}
      <p className="hint">Round tin or bottle: hold it lying down so the bars run flat, about 20 cm away. Tilt it a little if there is glare.</p>
    </>
  )
}

function NameSearch({ onPick }) {
  const [words, setWords] = useState('')
  const [results, setResults] = useState(null)
  const [busy, setBusy] = useState('')
  const run = async (e) => {
    e.preventDefault()
    setBusy('Searching…')
    try {
      const local = searchList(await saProducts(), words)
      setResults(local.length ? local : await search(words))
      setBusy('')
    } catch {
      setBusy('Could not search. Check your signal and try again in a minute.')
    }
  }
  return (
    <>
      <form className="row" onSubmit={run}>
        <input aria-label="Search products by name" placeholder="Search by name, e.g. maize meal" required value={words} onChange={(e) => setWords(e.target.value)} />
        <button>Search</button>
      </form>
      {busy && <p className="hint" role="status">{busy}</p>}
      {results && !busy && !results.length && <p className="hint">No match. Try fewer words.</p>}
      {results?.map((r) => (
        <div key={r.code} className="item">
          <span>{{ healthy: '✅ ', okay: '➖ ', unhealthy: '⚠️ ' }[rate(r)]}{r.name}<small>{Math.round(r.kcal)} kcal · {r.p} g protein per 100 g</small></span>
          <button type="button" onClick={() => { onPick(r); setResults(null) }}>Use</button>
        </div>
      ))}
    </>
  )
}

function Product({ code, found, data, update, onDone, onForget, offline, busy }) {
  const [name, setName] = useState(found?.name || '')
  const [kcal, setKcal] = useState(found?.kcal ?? '')
  const [p, setP] = useState(found?.p ?? '')
  const [grams, setGrams] = useState(found?.serving || 100)
  const [price, setPrice] = useState('')
  const [kj, setKj] = useState('')
  const [reading, setReading] = useState('')
  const [shot, setShot] = useState('')
  const [failed, setFailed] = useState(false)
  useEffect(() => () => { if (shot) URL.revokeObjectURL(shot) }, [shot])

  const scanLabel = async (e) => {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file) return
    setShot(URL.createObjectURL(file))
    setFailed(false)
    setReading('Reading the label… the first time takes longer.')
    try {
      const values = parseLabel(await readLabel(file))
      if (!values) setFailed(true)
      if (!values) return setReading('Could not read it. Fill the frame with the table, flat and well lit, or type the figures.')
      setKcal(values.kcal)
      setP(values.p ?? '')
      setKj('')
      setReading(`Read ${values.kcal} kcal${values.p === null ? ', but not the protein' : ` and ${values.p} g protein`} per 100 g. Check this against the label, give it a name, then tap a button below to save it.`)
    } catch {
      setReading('The label reader could not start. The first use needs signal; after that it works without.')
    }
  }
  const list = [...Object.entries(FOODS).map(([id, f]) => ({ id, name: f.name })), ...data.extra]
  const [pack, setPack] = useState(found?.pack || '')
  const [match, setMatch] = useState(null)
  const itemId = match ?? (guessFood(name) || data.extra.find((i) => i.name.toLowerCase() === name.toLowerCase())?.id || '')
  const egg = itemId === 'eggs'
  const [eggs, setEggs] = useState(2)
  const eating = egg ? Number(eggs) * 55 : grams
  const stock = () => ({ id: crypto.randomUUID(), food: FOODS[itemId] ? itemId : '', name: name || `Barcode ${code}`, grams: Number(pack) || null })

  const stillGuess = !!found?.estimated && Number(kcal) === found.kcal
  const remember = (d) => (kcal === '' ? d.products : { ...d.products, [cacheKey(code)]: { name, kcal: Number(kcal), p: Number(p) || 0, serving: Number(grams) || 100, tags: found?.tags, pack: Number(pack) || '', estimated: stillGuess ? found.estimated : undefined } })

  const before = () => ({ pantry: data.pantry, bought: data.bought, ticked: data.ticked, log: data.log })
  // tick the shopping list, and say which lines were ticked
  const tick = () => {
    const ids = tickFor(FOODS[itemId] ? itemId : '', name, data.extra)
    if (itemId && !ids.includes(itemId)) ids.push(itemId)
    const listed = new Set(shoppingList(1, data.avoid).map((i) => i.id))
    const names = ids.map((id) => (listed.has(id) ? FOODS[id].name : data.extra.find((x) => x.id === id)?.name)).filter(Boolean)
    return { ids, said: names.length ? ` Ticked on your list: ${[...new Set(names)].join(', ')}.` : ' It is not on your shopping list, so nothing was ticked.' }
  }
  const save = (purchase) => {
    const { ids, said } = tick()
    const old = before()
    update((d) => ({
      products: remember(d),
      pantry: [stock(), ...d.pantry],
      ticked: { ...d.ticked, ...Object.fromEntries(ids.map((id) => [id, true])) },
      ...(purchase && { bought: [{ id: crypto.randomUUID(), date: today(), code, name: name || `Barcode ${code}`, price: Number(price) || 0 }, ...d.bought] }),
    }))
    onDone(`${purchase ? 'Added to your shopping and your kitchen.' : 'Added to your kitchen.'}${said}`, old)
  }
  const bought = () => save(true)
  const have = () => save(false)

  const ate = () => {
    const old = before()
    update((d) => ({ products: remember(d) }))
    addLog(update, egg ? `${name}, ${amount('eggs', eating)}` : `${name}, ${grams} g`, (kcal * eating) / 100, ((Number(p) || 0) * eating) / 100)
    onDone('Added to today’s food.', old)
  }

  const canEat = name && kcal !== '' && eating > 0
  const [sa, setSa] = useState({})
  useEffect(() => { saProducts().then(setSa) }, [])
  const maker = !found || found.kcal === '' ? sameMaker(sa, code) : []
  const lastPaid = data.bought.find((b) => b.code === code && b.price > 0)
  const rating = rate({ name, tags: found?.tags, kcal, p })
  const brand = healthier(sa, { code, tags: found?.tags, kcal, p }, (n) => hits(n, data.avoid).length > 0)
  const suggestion = swap({ name, tags: found?.tags, kcal, p })
  const better = suggestion && !hits(suggestion.name, data.avoid).length ? suggestion : null
  const excluded = hits(`${name} ${found?.tags || ''}`, data.avoid)
  const instead = excluded.length ? replacement(guessFood(name), data.avoid) : null
  const listed = better && data.extra.some((i) => i.name === better.name)
  return (
    <section>
      <h2>{found ? found.name : 'New product'}</h2>
      <p className="hint">Barcode {code}{found ? ` · from ${found.source || 'your saved products'}` : ''}</p>
      {kcal !== '' && <p className="hint">{Math.round((kcal * eating) / 100)} kcal in {egg ? amount('eggs', eating) : `${grams} g`}{Number(pack) > 0 && <> · {Math.round((kcal * pack) / 100)} kcal in the whole pack</>}</p>}
      {lastPaid && <p className="hint">Last paid {lastPaid.price.toFixed(2)} on {lastPaid.date}</p>}
      {rating && <p className={`tag ${rating}`}>{{ healthy: '✅ Healthy choice', okay: '➖ Okay in moderation', unhealthy: '⚠️ Unhealthy for weight loss' }[rating]}</p>}
      {staple({ name, tags: found?.tags, kcal }) && <p className="hint">These figures are for dry weight. One portion is about 50 g dry, which cooks to about 150 g.</p>}
      {found && !found.source && <button className="plain" onClick={() => onForget(code)}>Not right? Forget my saved version</button>}
      {excluded.length > 0 && <p className="note" role="alert"><b>⚠️ On your don’t-eat list: {excluded.join(', ')}</b>{instead && <><br />Use {FOODS[instead].name.toLowerCase()} instead.</>}<br />This is a name match, not an allergy check. Read the label.</p>}
      {!found && inStore(code) && <p className="note">This is a shop’s own label for weighed or deli food, which no database has. Fill in the name and kcal once and the app remembers it, whatever the price next time.</p>}
      {busy && <p className="note" role="alert">The food database did not answer, so this may just be a busy moment. <button onClick={() => onForget(code)}>Try again</button></p>}
      {!found && !busy && !inStore(code) && <p className="note">{offline ? 'No signal. You can still mark it as bought, and scan again later for the nutrition.' : 'The barcode was read, but this product is not in the databases. Photograph its nutrition table below, or type it in, and the app remembers it.'}</p>}
      {stillGuess && <p className="note" role="alert"><b>These calories are an estimate</b>, taken from {found.estimated} similar product{found.estimated > 1 ? 's' : ''}. Check the label and change them if it differs.</p>}
      {found?.kcal === '' && <p className="note">Found, but its nutrition is missing. Photograph the label below, or type it in, and the app remembers it.</p>}
      {(!found || found.kcal === '') && (
        <label>No label? Use a similar food<select value="" onChange={(e) => { const f = FOODS[e.target.value]; if (f) { setKcal(f.kcal); setP(f.p); if (!name) setName(f.name); setMatch(e.target.value) } }}>
          <option value="">Choose…</option>
          {Object.entries(FOODS).map(([id, f]) => <option key={id} value={id}>{f.name}</option>)}
        </select></label>
      )}
      {maker.length > 0 && (
        <div className="note">
          <b>Probably the same maker as:</b>
          {maker.map((m) => (
            <div key={m.code} className="item">
              <span>{m.name}<small>{Math.round(m.kcal)} kcal · {m.p} g protein per 100 g</small></span>
              <button type="button" onClick={() => { setName(m.name.split(' · ').pop() + ' '); setKcal(m.kcal); setP(m.p); setPack(m.pack); setGrams(m.serving) }}>Use values</button>
            </div>
          ))}
          <small>Their calories are only a guide. Add the product name, and check the label.</small>
        </div>
      )}
      {(!found || found.kcal === '') && (
        <NameSearch onPick={(r) => { setName(r.name); setKcal(r.kcal); setP(r.p); setPack(r.pack); setGrams(r.serving) }} />
      )}
      {!found && !offline && !inStore(code) && <p className="hint"><a href={`https://world.openfoodfacts.org/cgi/product.pl?type=add&code=${code}`} target="_blank" rel="noreferrer">Add it to Open Food Facts</a> so it scans for everyone.</p>}
      <label>{failed ? '📷 Take the photo again' : '📷 Photograph the nutrition table'}<input type="file" accept="image/*" capture="environment" onChange={scanLabel} /></label>
      {reading && <p className="note" role="status">{reading}</p>}
      {shot && <img className="shot" src={shot} alt="The label photo you took" />}
      <label>Name<input value={name} onChange={(e) => setName(e.target.value)} /></label>
      <div className="row">
        <label>kcal per 100 g<input type="number" inputMode="decimal" min="0" max="900" value={kcal} onChange={(e) => setKcal(e.target.value)} /></label>
        <label>Protein per 100 g<input type="number" inputMode="decimal" min="0" max="100" value={p} onChange={(e) => setP(e.target.value)} /></label>
      </div>
      {brand && <div className="note" role="status"><b>Healthier option in the same aisle: {brand.name}</b><br />{brand.kcal} kcal and {brand.p} g protein per 100 g, against {Math.round(kcal)} kcal and {Number(p) || 0} g here.</div>}
      <label>Or energy in kJ per 100 g, as printed on the label<input type="number" inputMode="decimal" min="0" max="3800" placeholder="kJ" value={kj} onChange={(e) => { setKj(e.target.value); setKcal(e.target.value === '' ? '' : Math.min(900, Math.round(e.target.value / 4.184))) }} /></label>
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
      {egg
        ? <label>Eggs in the pack<input type="number" inputMode="numeric" min="1" max="360" value={pack ? Math.round(pack / 55) : ''} onChange={(e) => setPack(e.target.value && e.target.value * 55)} /></label>
        : <label>Amount in the pack (g or ml)<input type="number" inputMode="numeric" min="1" max="20000" value={pack} onChange={(e) => setPack(e.target.value)} /></label>}
      <button onClick={have}>🏠 I have it at home</button>
      <button onClick={bought}>🛒 I bought it</button>
      {!egg && <div className="row">
        {[['½ pack', 0.5], ['1 serving', 0], ['Whole pack', 1]].map(([t, f]) => {
          const g = f ? Math.round(Number(pack) * f) : Number(found?.serving) || 100
          return g > 0 && <button key={t} type="button" className="plain" onClick={() => setGrams(g)}>{t} ({g} g)</button>
        })}
      </div>}
      {egg
        ? <label>Eggs eaten<input type="number" inputMode="numeric" min="1" max="20" value={eggs} onChange={(e) => setEggs(e.target.value)} /></label>
        : <label>Grams eaten<input type="number" inputMode="numeric" min="1" max="3000" value={grams} onChange={(e) => setGrams(e.target.value)} /></label>}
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

  const find = async (code, skipSaved) => {
    setCamera(false)
    setItem(null)
    setUndo(null)
    if (!validBarcode(code)) return setStatus('That number is not a valid barcode, so a digit is probably wrong. Check it against the one printed under the bars.')
    update((d) => ({ recent: [code, ...d.recent.filter((c) => c !== code)].slice(0, 6) }))
    const saved = !skipSaved && data.products[cacheKey(code)]
    if (saved) return setItem({ code, found: saved })
    setStatus('Looking it up…')
    const listed = !inStore(code) && findSaved(await saProducts(), code)
    if (listed && listed.kcal !== '') { setStatus(''); return setItem({ code, found: listed }) }
    // no calories anywhere: fill in an estimate from near-identical products, marked as one
    const guess = async (found) => {
      if (!found || found.kcal !== '') return found
      const e = estimate(await saProducts(), found.name, code)
      return e ? { ...found, kcal: e.kcal, p: e.p, estimated: e.count } : found
    }
    try {
      const online = await lookup(code)
      setItem({ code, found: await guess(listed && !(online && online.kcal !== '') ? listed : online) })
    } catch {
      setItem(listed ? { code, found: await guess(listed) } : { code, found: null, offline: !navigator.onLine, busy: navigator.onLine })
    }
    setStatus('')
  }

  const forget = (code) => {
    update((d) => ({ products: Object.fromEntries(Object.entries(d.products).filter(([k]) => k !== cacheKey(code))) }))
    find(code, true)
  }

  const [undo, setUndo] = useState(null)
  const done = (message, old) => { setItem(null); setStatus(message); setUndo(old || null) }

  return (
    <>
      <h1>Scan food</h1>
      {status && <p className="note" role="status">{status}{' '}{undo && <button className="plain" onClick={() => { update(() => undo); setUndo(null); setStatus('Undone.') }}>Undo</button>}</p>}
      {item ? (
        <Product key={item.code} {...item} data={data} update={update} onDone={done} onForget={forget} />
      ) : (
        <section>
          {camera ? <Camera onCode={find} /> : null}
          <button onClick={() => { setCamera(!camera); setStatus('') }}>{camera ? 'Stop camera' : '📷 Scan a barcode'}</button>
          <label>Or take a close, sharp photo of the barcode<input type="file" accept="image/*" capture="environment" onChange={async (e) => {
            const file = e.target.files[0]
            e.target.value = ''
            if (!file) return
            setCamera(false)
            try { find(await readPhoto(file)) } catch { setStatus('No barcode found in that photo. Get closer, avoid glare, or type the number.') }
          }} /></label>
          <form className="row" onSubmit={(e) => { e.preventDefault(); find(manual); setManual('') }}>
            <input aria-label="Barcode number" inputMode="numeric" pattern="\d{6,14}" required placeholder="Or type the barcode" value={manual} onChange={(e) => setManual(e.target.value.trim())} />
            <button>Look up</button>
          </form>
          {data.recent.length > 0 && <p className="hint">Recent: <button type="button" className="plain" onClick={() => update(() => ({ recent: [] }))}>Clear</button>{data.recent.map((c) => <button key={c} type="button" className="plain" onClick={() => find(c)}>{(data.products[cacheKey(c)]?.name || c).slice(0, 18)}</button>)}</p>}
          <p className="hint">South African products work with no signal. Data from Open Food Facts (ODbL) and USDA FoodData Central. Fresh veg and loose items: add them on the Today tab.</p>
        </section>
      )}
    </>
  )
}
