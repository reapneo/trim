// Reads the text of a photographed nutrition label on the phone itself; the photo is never sent anywhere.
// The reader (about 7 MB) is fetched the first time it is used and then kept for use with no signal.
const url = (file) => new URL(`ocr/${file}`, document.baseURI).href

export async function readLabel(file) {
  const { createWorker } = (await import('tesseract.js')).default
  const bitmap = await createImageBitmap(file)
  // 2000 px wide reads best: phone photos are shrunk, small pictures enlarged
  const scale = 2000 / Math.max(bitmap.width, bitmap.height)
  const canvas = document.createElement('canvas')
  canvas.width = bitmap.width * scale
  canvas.height = bitmap.height * scale
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  // every phone that can run this app supports SIMD, so only that one engine is shipped
  const worker = await createWorker('eng', 1, { workerPath: url('worker.min.js'), corePath: url('tesseract-core-simd-lstm.wasm.js'), langPath: new URL('ocr', document.baseURI).href, workerBlobURL: false, cacheMethod: 'none' })
  try { return (await worker.recognize(canvas)).data.text } finally { await worker.terminate() }
}
