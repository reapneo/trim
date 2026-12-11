import { useEffect, useState } from 'react'

const KEY = 'trim'
export const EMPTY = {
  profile: null, start: null, weights: [], log: [], days: {}, habits: {},
  ticked: {}, extra: [], bought: [], products: {}, pantry: [], avoid: [], water: {}, waist: [], budget: '', burn: {}, walk: {}, lastBackup: null, recent: [],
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

export function useStore() {
  const [data, setData] = useState(load)
  useEffect(() => localStorage.setItem(KEY, JSON.stringify(data)), [data])
  const update = (fn) => setData((d) => ({ ...d, ...fn(d) }))
  return [data, update]
}
