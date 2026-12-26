// One repetition of each anti-snoring exercise as [what to do, seconds].
// blender/mouth.py animates the same timings; snore.test.js keeps the two in step.
export const REPS = 20
export const MOVES = [
  { id: 'slide', name: 'Tongue slide', how: 'Touch the roof of your mouth just behind your top teeth with your tongue tip, then slide it backwards.', steps: [['Tip behind your top teeth', 1.5], ['Slide it back', 3], ['Relax', 1.5]] },
  { id: 'suction', name: 'Tongue suction', how: 'Suck your whole tongue flat against the roof of your mouth and hold it there.', steps: [['Suck up', 1], ['Hold', 5], ['Relax', 2]] },
  { id: 'backdown', name: 'Back of tongue down', how: 'Keep the tip touching your bottom front teeth and push the back of your tongue down.', steps: [['Push down', 1.2], ['Hold', 2], ['Relax', 1.8]] },
  { id: 'aah', name: 'Say “aaah”', how: 'Say a long “aaah” and lift the soft back of the roof of your mouth.', steps: [['Say “aaah”', 1], ['Hold', 5], ['Relax', 2]] },
]

export const repSeconds = (move) => move.steps.reduce((t, [, s]) => t + s, 0)

// Where you are after some seconds: repetition, instruction and whole seconds left in it. null when finished.
export function position(move, elapsed) {
  const rep = Math.floor(elapsed / repSeconds(move) + 1e-9)
  if (rep >= REPS) return null
  let t = elapsed - rep * repSeconds(move)
  for (const [i, [say, secs]] of move.steps.entries()) {
    if (t < secs - 1e-9) return { rep: rep + 1, step: i, say, left: Math.ceil(secs - t - 1e-9) }
    t -= secs
  }
  return { rep: rep + 1, step: 0, say: move.steps[0][0], left: Math.ceil(move.steps[0][1]) }
}
