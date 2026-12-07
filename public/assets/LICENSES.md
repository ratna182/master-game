# Asset Licenses & Compression Pipeline

All external assets placed in `/public/assets/` must be **CC0** or **CC-BY** (e.g., Poly Haven, ambientCG, Quaternius, Kenney).

## Recommended Compression Commands
- **GLB (Draco/Meshopt)**:
  ```bash
  npx @gltf-transform/cli optimize input.glb output.glb --compress draco --texture-compress webp
  ```
- **Textures (KTX2)**:
  ```bash
  npx @gltf-transform/cli ktx2 input.glb output.glb
  ```
Keep total `/public/assets/` payload <= 25 MB for Android WebView.
