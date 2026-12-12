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

## Features at a glance

- Scanning “I have it at home” or “I bought it” ticks the shopping list; finished foods come back onto it.
- Today shows the day’s meals with amounts, how to make them and what you still need.
- Not found? Photograph the nutrition table and the app reads calories and protein from it, on the phone.

Food scanning (offline South African list, Open Food Facts, USDA) with healthy/unhealthy tags and healthier alternatives, meals log, water, walking, waist and weight tracking with trend, recipes from what is in your kitchen, don't-eat list with replacements, shopping list with budget, animated workouts with back-care mode, Garmin CSV import and live heart rate (Web Bluetooth), backup and CSV export. All data stays on the phone.
