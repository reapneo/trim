import { useEffect, useState } from 'react'

const KEY = 'trim'
export const EMPTY = {
  profile: null, start: null, weights: [], log: [], days: {}, habits: {},
  ticked: {}, extra: [], bought: [], products: {}, pantry: [], avoid: [], water: {}, waist: [], budget: '', burn: {}, walk: {}, lastBackup: null, recent: [], notes: {}, favs: [], mute: false, level: 0, swaps: {},
}

export const isBackup = (d) => d && Array.isArray(d.weights) && Array.isArray(d.log) && Array.isArray(d.bought)

function load() {
  const raw = localStorage.getItem(KEY)
  try {
    return { ...EMPTY, ...JSON.parse(raw) }
  } catch {
    localStorage.setItem(KEY + '-damaged', raw) // keep it rather than overwrite
    return EMPTY
  }
}

let warned = false
export function useStore() {
  const [data, setData] = useState(load)
  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(data)) } catch {
      if (!warned) { warned = true; alert('Could not save. The phone storage may be full. Save a backup from the Plan tab.') }
    }
  }, [data])
  const update = (fn) => setData((d) => ({ ...d, ...fn(d) }))
  return [data, update]
}

export function saveBackup(data, update) {
  const date = new Date().toLocaleDateString('en-CA')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }))
  a.download = `trim-backup-${date}.json`
  a.click()
  URL.revokeObjectURL(a.href)
  update(() => ({ lastBackup: date }))
}
