// Animations are side cut-aways rendered by blender/mouth.py
const MOVES = [
  { id: 'slide', name: 'Tongue slide', how: 'Touch the roof of your mouth just behind your top teeth with your tongue tip, then slide it backwards. 20 times.' },
  { id: 'suction', name: 'Tongue suction', how: 'Suck your whole tongue flat against the roof of your mouth. Hold 5 seconds, 20 times.' },
  { id: 'backdown', name: 'Back of tongue down', how: 'Keep the tip touching your bottom front teeth and push the back of your tongue down. 20 times.' },
  { id: 'aah', name: 'Say “aaah”', how: 'Say a long “aaah” and lift the soft back of the roof of your mouth. Hold 5 seconds, 20 times.' },
]

export default function Snore() {
  return (
    <section>
      <h2>Stop snoring <small>mouth and throat, 8 min a day</small></h2>
      <p>In a small <a href="https://pubmed.ncbi.nlm.nih.gov/25950418/" target="_blank" rel="noreferrer">3-month trial</a> of daily mouth and throat exercises, people snored less often and more quietly. Weight loss, sleeping on your side and no alcohol before bed help too.</p>
      <p className="note">Pauses in breathing, gasping or choking at night, or being very sleepy by day can mean sleep apnoea. See a doctor.</p>
      {MOVES.map((m) => (
        <details key={m.name}>
          <summary>{m.name}</summary>
          <img className="anim" src={`anim/mouth-${m.id}.webp`} alt={`Side cut-away of the mouth: ${m.name}`} width="480" height="480" />
          <p>{m.how}</p>
        </details>
      ))}
    </section>
  )
}
