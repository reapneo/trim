import { useState, useEffect, lazy, Suspense } from 'react'
import { useStore } from './store.js'
import { targets } from './calc.js'
import Today from './Today.jsx'
import Shop from './Shop.jsx'
import Move from './Move.jsx'
import Cook from './Cook.jsx'
import Plan, { ProfileForm } from './Plan.jsx'

// fetched straight after the first screen, so it is ready before the tab is tapped and survives an app update
const loadScan = () => import('./Scan.jsx')
const Scan = lazy(loadScan)

const TABS = { Today: '🏠', Scan: '📷', Shop: '🛒', Cook: '🍳', Move: '🏃', Plan: '📈' }
const SCREENS = { Today, Scan, Shop, Cook, Move, Plan }

export default function App() {
  const [data, update] = useStore()
  const [tab, setTab] = useState('Today')
  useEffect(() => { loadScan() }, [])

  if (!data.profile)
    return (
      <main>
        <h1>Welcome to Trim</h1>
        <p>A few details so your calorie target is yours. They stay on this phone.</p>
        <ProfileForm data={data} update={update} />
      </main>
    )

  const Screen = SCREENS[tab]
  return (
    <>
      <main>
        <Suspense fallback={<p className="hint">Loading…</p>}>
          <Screen data={data} update={update} goals={targets(data.profile, data.weights)} />
        </Suspense>
      </main>
      <nav>
        {Object.entries(TABS).map(([name, icon]) => (
          <button key={name} aria-current={tab === name ? 'page' : undefined} onClick={() => { setTab(name); window.scrollTo(0, 0) }}>
            <span aria-hidden="true">{icon}</span>
            {name}
          </button>
        ))}
      </nav>
    </>
  )
}
