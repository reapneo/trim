# Trim

Phone web app for weight loss: calorie and protein targets, barcode scanning, cheap-food meal plan and shopping list, guided workouts. Works offline once opened. All personal data stays on the phone.

```
npm install
npm run dev      # develop
npm test         # calculation checks
npm run build    # output in dist/
```

Animations: `blender -b --python blender/render.py` (Blender 5.3 with the MPFB add-on, ffmpeg on PATH).

Product data: [Open Food Facts](https://world.openfoodfacts.org) (ODbL).
General information, not medical advice.

## Offline product list

`public/sa-products.json` is extracted from [Open Food Facts](https://openfoodfacts.org) and is available under the [Open Database License](https://opendatacommons.org/licenses/odbl/1-0/). Rebuild it with `scripts/sa-products.mjs`.
