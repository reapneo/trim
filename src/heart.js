// Standard Bluetooth heart rate: Garmin watches send it when "Broadcast Heart Rate" is on. Chrome on Android only (Web Bluetooth).
export const bpm = (v) => (v.getUint8(0) & 1 ? v.getUint16(1, true) : v.getUint8(1))

export const heartSupported = () => typeof navigator !== 'undefined' && !!navigator.bluetooth

// Pairs with a heart rate sensor and calls onBpm for every reading. Returns a function that disconnects.
export async function connectHeart(onBpm) {
  const device = await navigator.bluetooth.requestDevice({ filters: [{ services: ['heart_rate'] }] })
  const server = await device.gatt.connect()
  const ch = await (await server.getPrimaryService('heart_rate')).getCharacteristic('heart_rate_measurement')
  ch.addEventListener('characteristicvaluechanged', (e) => onBpm(bpm(e.target.value)))
  await ch.startNotifications()
  return () => device.gatt.disconnect()
}
