import { Component } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import App from './App.jsx'
import './styles.css'

class Boundary extends Component {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  save = () => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([localStorage.getItem('trim') || '{}'], { type: 'application/json' }))
    a.download = 'trim-backup-rescue.json'
    a.click()
  }
  render() {
    return this.state.failed ? (
      <main>
        <h1>Something went wrong</h1>
        <p>Your data is still on this phone. Save a copy, then reload.</p>
        <button onClick={this.save}>Save my data</button>
        <button onClick={() => location.reload()}>Reload</button>
      </main>
    ) : this.props.children
  }
}

registerSW({ immediate: true })
navigator.storage?.persist?.() // ask the phone not to evict food and weight history
createRoot(document.getElementById('root')).render(<Boundary><App /></Boundary>)
