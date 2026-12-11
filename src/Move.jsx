import { useEffect, useState } from 'react'
import { EXERCISES } from './data.js'
import { today, week, workout } from './calc.js'

const Anim = ({ ex }) => <img className="anim" src={`anim/${ex.id}.webp`} alt={`Animated demonstration of ${ex.name}`} width="480" height="480" />

function Player({ plan, onExit, onFinish }) {
  const steps = []
  for (let r = 1; r <= plan.rounds; r++)
    for (const ex of EXERCISES) steps.push({ ex, r, rest: true, secs: plan.rest }, { ex, r, rest: false, secs: plan.work })
  const [i, setI] = useState(0)
  const [left, setLeft] = useState(steps[0].secs)
  const [paused, setPaused] = useState(false)
  const step = steps[i]

  const go = (n) => {
    if (n >= steps.length) return onFinish()
    setI(n)
    setLeft(steps[n].secs)
    navigator.vibrate?.(200)
  }

  useEffect(() => {
    if (paused) return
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
      <p className={step.rest ? 'timer rest' : 'timer'} role="timer">{left}</p>
      <p>{step.ex.tip}</p>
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
  const w = week(data.start)
  const plan = workout(w)
  const done = Object.keys(data.habits).filter((d) => data.habits[d].workout)
  const thisWeek = done.filter((d) => week(data.start, d) === w).length

  const finish = () => {
    update((d) => ({ habits: { ...d.habits, [today()]: { ...d.habits[today()], workout: true } }, days: { ...d.days, [today()]: 1 } }))
    setPlaying(false)
    alert('Workout done. Well done!')
  }

  if (playing) return <Player plan={plan} onExit={() => setPlaying(false)} onFinish={finish} />

  return (
    <>
      <h1>Workout · week {w}</h1>
      <p>{plan.rounds} rounds, {plan.work} s work, {plan.rest} s rest. Aim for 4 days a week, walk on the other days. Done this week: <b>{thisWeek}/4</b></p>
      <button onClick={() => setPlaying(true)}>▶ Start workout</button>
      <p className="note">No exercise burns fat from one spot. Belly and FUPA shrink as your total body fat drops (food does most of that); these moves tone the muscle underneath. Stop for pain, dizziness or chest pain. Pregnant, recently gave birth or have a belly muscle gap: ask a doctor or physio first.</p>
      {EXERCISES.map((ex) => (
        <section key={ex.id}>
          <h2>{ex.name} <small>{ex.does}</small></h2>
          <Anim ex={ex} />
          <p>{ex.tip}</p>
        </section>
      ))}
    </>
  )
}
