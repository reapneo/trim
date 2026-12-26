import { useEffect, useRef, useState } from 'react'
import { MOVES, REPS, repSeconds, position } from './snore.js'

// Animations are side cut-aways rendered by blender/mouth.py
const TOTAL = Math.round(MOVES.reduce((t, m) => t + repSeconds(m) * REPS, 0) / 60)

function Exercise({ move }) {
  const still = `anim/mouth-${move.id}.webp`
  const [src, setSrc] = useState(still)
  const [now, setNow] = useState(null) // position while counting
  const [done, setDone] = useState(false)
  const timer = useRef(null)
  const stop = () => { clearInterval(timer.current); setNow(null) }
  useEffect(() => () => clearInterval(timer.current), [])
  useEffect(() => () => { if (src !== still) URL.revokeObjectURL(src) }, [src, still])

  const start = async () => {
    // a fresh copy of the picture starts playing from its first frame, so it stays in step with the count
    const blob = await fetch(still).then((r) => r.blob()).catch(() => null)
    if (blob) setSrc(URL.createObjectURL(blob))
    const began = Date.now()
    let step = -1
    setDone(false)
    setNow(position(move, 0))
    clearInterval(timer.current)
    timer.current = setInterval(() => {
      const p = position(move, (Date.now() - began) / 1000)
      if (!p) { stop(); setDone(true); return navigator.vibrate?.([200, 100, 200]) }
      if (p.step !== step) navigator.vibrate?.(60) // feel the change with your eyes on the mirror
      step = p.step
      setNow(p)
    }, 200)
  }

  return (
    <details onToggle={(e) => !e.target.open && stop()}>
      <summary>{move.name}</summary>
      <img className="anim" src={src} alt={`Side cut-away of the mouth: ${move.name}`} width="480" height="480" />
      <p>{move.how} {REPS} times. Orange shows what is working and which way it moves.</p>
      {now && <p className="player" role="status"><span className="timer">{now.left}</span><br /><b>{now.say}</b><br />{now.rep} of {REPS}</p>}
      {done && <p className="note" role="status">✅ {REPS} done.</p>}
      {now ? <button className="plain" onClick={stop}>Stop</button> : <button onClick={start}>▶ Do it with me ({Math.round((repSeconds(move) * REPS) / 60)} min)</button>}
    </details>
  )
}

export default function Snore() {
  return (
    <section>
      <h2>Stop snoring <small>mouth and throat, about {TOTAL} min a day</small></h2>
      <p>In a small <a href="https://pubmed.ncbi.nlm.nih.gov/25950418/" target="_blank" rel="noreferrer">3-month trial</a> of daily mouth and throat exercises, people snored less often and more quietly. Weight loss, sleeping on your side and no alcohol before bed help too.</p>
      <p className="note">Pauses in breathing, gasping or choking at night, or being very sleepy by day can mean sleep apnoea. See a doctor.</p>
      {MOVES.map((m) => <Exercise key={m.id} move={m} />)}
    </section>
  )
}
