
## Asset Pipeline (`npm run assets:process`)

Reads raw PNGs from `assets-src/` (never overwritten) and outputs optimized WebP assets to `public/assets/`:

```bash
npm run assets:process
```

### Tuning Chroma-Key & Tiling
- **Tolerance** (default `45`): controls how aggressively green backgrounds (`skyline_far.png`, `skyline_near.png`, `btn_*.png`) are keyed out with 1px edge feathering.
  ```bash
  node scripts/process-assets.mjs --tolerance=60
  # or
  CHROMA_TOLERANCE=30 npm run assets:process
  ```
- **Disable seamless border blend** on `asphalt.png` / `facade.png`:
  ```bash
  node scripts/process-assets.mjs --no-tile
  ```
