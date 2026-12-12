// Puts the text-recognition files where the built app serves them from.
import { copyFileSync, mkdirSync, existsSync } from 'node:fs'
mkdirSync('public/ocr', { recursive: true })
const core = existsSync('node_modules/tesseract.js-core') ? 'node_modules/tesseract.js-core' : 'node_modules/tesseract.js/node_modules/tesseract.js-core'
for (const f of ['node_modules/tesseract.js/dist/worker.min.js', `${core}/tesseract-core-simd-lstm.wasm.js`, 'node_modules/@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz'])
  copyFileSync(f, `public/ocr/${f.split('/').pop()}`)
