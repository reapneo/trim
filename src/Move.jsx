import { useEffect, useState } from 'react'
import { routine, WORKOUTS } from './data.js'
import Snore from './Snore.jsx'
import { today, week, workout } from './calc.js'
import { connectHeart, heartSupported } from './heart.js'

const Anim = ({ ex }) => <img className="anim" src={`anim/${ex.id}.webp`} alt={`Animated demonstration of ${ex.name}`} width="480" height="480" />

let audio
const beepNow = (hz, ms) => {
  try {
    audio ??= new AudioContext()
    const o = audio.createOscillator()
    o.frequency.value = hz
    o.connect(audio.destination)
    o.start()
    o.stop(audio.currentTime + ms / 1000)
  } catch { /* no audio available */ }
}

const tip = (ex, back) => (back && ex.backTip ? `${ex.tip} Bad back: ${ex.backTip}` : ex.tip)

function Player({ moves, plan, back, onExit, onFinish, hr, mute }) {
  const beep = (...a) => !mute && beepNow(...a)
  const steps = []
  for (let r = 1; r <= plan.rounds; r++)
    for (const ex of moves) steps.push({ ex, r, rest: true, secs: plan.rest }, { ex, r, rest: false, secs: plan.work })
  const [i, setI] = useState(0)
  const [left, setLeft] = useState(steps[0].secs)
  const [paused, setPaused] = useState(false)
  const step = steps[i]

  const go = (n) => {
    if (n >= steps.length) return onFinish()
    setI(n)
    setLeft(steps[n].secs)
    navigator.vibrate?.(200)
    beep(880, 300)
  }

  useEffect(() => {
    if (paused) return
    if (left <= 4 && left > 1) beep(440, 80)
    const t = setTimeout(() => (left > 1 ? setLeft(left - 1) : go(i + 1)), 1000)
    return () => clearTimeout(t)
  })

  useEffect(() => {
    let lock
    navigator.wakeLock?.request('screen').then((l) => (lock = l)).catch(() => {})
    return () => lock?.release()
  }, [])

  return (
    <section className="player">
      <h2>{step.rest ? `Get ready: ${step.ex.name}` : step.ex.name}</h2>
      <p>Round {step.r} of {plan.rounds}</p>
      <Anim ex={step.ex} />
      {hr > 0 && <p>❤️ <b>{hr}</b> bpm</p>}
      <p className={step.rest ? 'timer rest' : 'timer'} role="timer">{left}</p>
      <p><b>Working:</b> {step.ex.muscles}</p>
      <p>{tip(step.ex, back)}</p>
      <div className="row">
        <button onClick={() => setPaused(!paused)}>{paused ? 'Resume' : 'Pause'}</button>
        <button onClick={() => go(i + 1)}>Skip</button>
        <button className="plain" onClick={onExit}>Quit</button>
      </div>
    </section>
  )
}

export default function Move({ data, update }) {
  const [playing, setPlaying] = useState(false)
  const [hr, setHr] = useState(0)
  const [hrOn, setHrOn] = useState(false)
  const pair = () => connectHeart(setHr).then(() => setHrOn(true)).catch((e) => e.name !== 'NotFoundError' && alert('Could not connect. On the watch turn on Broadcast Heart Rate, then try again.'))
  const back = !!data.profile.backCare
  const w = week(data.start)
  const base = workout(w)
  const plan = { ...base, rounds: Math.max(1, base.rounds + (data.level || 0)) }
  const done = Object.keys(data.habits).filter((d) => data.habits[d].workout)
  const thisWeek = done.filter((d) => week(data.start, d) === w).length

  const [picked, setPicked] = useState(null)
  const day = picked ?? done.length % WORKOUTS.length // the next one in turn after each finished workout
  const moves = routine(back, day)

  const finish = () => {
    update((d) => ({ habits: { ...d.habits, [today()]: { ...d.habits[today()], workout: true } }, days: { ...d.days, [today()]: 1 } }))
    setPlaying(false)
    setPicked(null)
    alert('Workout done. Well done! Walk slowly for a minute and stretch.')
  }

  if (playing) return <Player moves={moves} mute={data.mute} hr={hr} plan={plan} back={back} onExit={() => setPlaying(false)} onFinish={finish} />

  return (
    <>
      <h1>Workout · week {w}</h1>
      <p>{plan.rounds} rounds, {plan.work} s work, {plan.rest} s rest. Aim for 4 days a week, walk on the other days. Done this week: <b>{thisWeek}/4</b></p>
      <label className="check">
        <input type="checkbox" checked={back} onChange={() => update((d) => ({ profile: { ...d.profile, backCare: !back } }))} />
        I have back problems (gentler moves)
      </label>
      {back && <p className="note">Jumping, mountain climbers, crunches and leg flutters are left out. Move slowly and stop if pain increases. See a doctor first after an injury or surgery, and urgently for numbness, leg weakness, or loss of bladder or bowel control.</p>}
      <p className="hint">About {Math.round((moves.length * plan.rounds * (plan.work + plan.rest)) / 60)} minutes. Workouts finished so far: {done.length}</p>
      <p className="hint">Last 4 weeks. A coloured square is a day you did a workout; the last one is today.</p>
      <div className="cal" aria-label="Last 28 days">
        {Array.from({ length: 28 }, (_, i) => new Date(Date.now() - (27 - i) * 864e5).toLocaleDateString('en-CA')).map((d) => <span key={d} title={d} className={data.habits[d]?.workout ? 'on' : ''} />)}
      </div>
      <label className="check"><input type="checkbox" checked={!!data.mute} onChange={() => update((d) => ({ mute: !d.mute }))} /> Mute workout beeps</label>
      {heartSupported() && (hrOn ? <p className="hint">❤️ Heart rate connected{hr ? `: ${hr} bpm` : ''}. It shows during the workout.</p> : <button className="plain" onClick={pair}>⌚ Show my heart rate (Garmin: turn on Broadcast Heart Rate)</button>)}
      <label>How hard<select value={data.level || 0} onChange={(e) => update(() => ({ level: +e.target.value }))}><option value={-1}>Easier (one round less)</option><option value={0}>Normal</option><option value={1}>Harder (one round more)</option></select></label>
      {data.habits[today()]?.workout && <p className="note">✅ Done today. Rest or go for a walk, and come back tomorrow.</p>}
      <label>Today’s workout<select value={day} onChange={(e) => setPicked(+e.target.value)}>{WORKOUTS.map((w, i) => <option key={w.name} value={i}>{w.name}</option>)}</select></label>
      <button onClick={() => setPlaying(true)}>▶ Start workout</button>
      <p className="note">No exercise burns fat from one spot. Belly and FUPA shrink as your total body fat drops (food does most of that); these moves tone the muscle underneath. Stop for pain, dizziness or chest pain. Pregnant, recently gave birth or have a belly muscle gap: ask a doctor or physio first.</p>
      <p className="hint">The orange glow shows the muscles each move works.</p>
      <details>
        <summary>See each exercise ({moves.length})</summary>
      {moves.map((ex) => (
        <section key={ex.id}>
          <h2>{ex.name} <small>{ex.does}</small></h2>
          <Anim ex={ex} />
          <p><b>Working:</b> {ex.muscles}</p>
          <p>{tip(ex, back)}</p>
        </section>
      ))}
      </details>
      <Snore />
    </>
  )
}
