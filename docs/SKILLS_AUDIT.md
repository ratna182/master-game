# Skills audit — Village Run

Read-only audit of local skill folders under `D:\Project\game inter\`. Nothing installed, nothing copied. Each SKILL.md was located; the ones relevant to Godot 4 + GDScript were read in full for the risk review. Skipped engines (Three.js/Unity/Unreal/Phaser/PixiJS/Roblox/Bevy/Defold/Love2D/Pygame/ebitengine) are listed only in the counts below — no rows, no recommendation.

## Folder coverage

| folder (mapped) | skills found | notes |
|---|---|---|
| gamedev-agent-skills → `awesome-gamedev-agent-skills` | ~70 SKILL.md under `skills/` + `router/SKILL.md` | Godot + disciplines relevant below; everything else skipped (wrong engine) |
| Godot → `godot` | 0 | Godot engine source only (README/CHANGELOG etc.); no agent SKILL.md |
| tools-for-gamedev | 0 | folder does not exist under `D:\Project\game inter\` (closest: `awesome-GameDev-tool`) |
| gamedev-tool → `awesome-GameDev-tool` | 0 | no SKILL.md present |
| shaders | 0 | no top-level folder; only nested `shaders/` dirs inside godot/3d-game-shaders-for-beginners/node_modules |
| sky → `sky` | 0 | no SKILL.md |
| pixelfx → `pixelfx` | 1 | `skills/pixelfx/SKILL.md` — skip as-is (JS/Node library; see risk) |

## Audit table

| skill name | path | what it does | relevant to our sessions | license | risk review | recommendation |
|---|---|---|---|---|---|---|
| game-feel | `awesome-gamedev-agent-skills/skills/disciplines/game-feel/SKILL.md` | Trauma screen shake, hit-stop, eased tweens, squash/stretch, knockback; Godot 4.7 examples; accessibility toggles (reduce shake/flash). | juice session (jump/land/pickup/hit feel) | none stated | read-only GDScript + docs; no shell writes, no network fetches commanded | RECOMMEND |
| performance-optimization | `.../skills/disciplines/performance-optimization/SKILL.md` | Measure-then-fix loop; Godot headless frame-stats script (`--headless`, `--disable-vsync`, `Performance.get_monitor`), pooling, draw-call/instancing, per-frame allocation kill, mobile thermal headroom. | perf/mobile session, `--debug` overlay | none stated | read-only Godot CLI diagnostics; no writes outside project, no network | RECOMMEND |
| godot-gdscript | `.../skills/godot/godot-gdscript/SKILL.md` | GDScript 2.0 static typing, `@export`/`@onready`, `await`, 4.7 parse checks, `check_scripts_compile.gd`. | every session (typed GDScript mandatory) | none stated | read-only `godot --headless --script`/`--quit-after` + `grep` diagnostics; no mutations | RECOMMEND |
| godot-3d-essentials | `.../skills/godot/godot-3d-essentials/SKILL.md` | Camera3D, lights, WorldEnvironment/sky/fog/tonemap, StandardMaterial3D, GridMap; renderer method check (forward_plus/mobile/gl_compatibility). | voxel 3D renderer / emissive surface session | none stated | read-only Godot CLI + Movie Maker frame dump; no writes outside project | RECOMMEND |
| godot-export | `.../skills/godot/godot-export/SKILL.md` | `export_presets.cfg`, CLI export (`--export-release`/`--export-pack`/`--main-pack`), Android SDK/keystore, web COOP/COEP, `user://` save path. | Android export session | none stated | standard Godot export CLI; keystore/signing are user-driven, not skill writes | RECOMMEND |
| input-systems | `.../skills/disciplines/input-systems/SKILL.md` | InputMap named actions, edge vs held, radial deadzone, 150 ms press buffer, conflict-checked rebinding, `physical_keycode` (AZERTY-safe), headless binding audit. | input normalization session (swipe/keyboard, 150 ms buffer) | none stated | read-only GDScript + `godot --headless` audit; no network, no writes outside project | RECOMMEND |
| godot-shaders | `.../skills/godot/godot-shaders/SKILL.md` | Godot Shading Language `.gdshader` syntax (canvas_item/spatial/particles), `source_color` uniforms, headless compile check via `get_shader_uniform_list()`. | emissive/unlit voxel surface + shader session | none stated | read-only Godot CLI compile check; headless uses dummy renderer, no GPU writes | RECOMMEND |
| create-game-assets | `.../skills/disciplines/create-game-assets/SKILL.md` | Art brief, asset manifest with source/license/approval, raster QA scripts (`asset_report.py`, `build_preview_sheet.py`), nearest-neighbour pixel rules, provenance. | voxel model JSON + palette + reference QA session | none stated | runs local Python/Pillow QA scripts only; no network, no writes outside project | RECOMMEND |
| pixelfx | `pixelfx/skills/pixelfx/SKILL.md` | JS/Node pixel-art VFX library (244 effects), two color/light buffers, palette ramps, Bayer dither, sprite-sheet export. | shader/voxel effect IDEAS only — reimplement in Godot shading language, do not copy JS | MIT | HIGH: `git clone https://github.com/patch-gg/pixelfx` (network, writes outside project); `curl -fsSL https://patch.gg/install.sh \| sh` and `irm ... \| iex` (pipes remote code to shell); `npm i -g @patchgg/cli`; `pch publish` publishes publicly to patch.gg | SKIP as-is; reuse only the effect ideas (two-buffer color+additive light, palette ramps, dithered alpha, glow-as-color+alpha) reimplemented in Godot `ShaderMaterial`/GDScript |

## Skipped (not recommended — wrong engine or out of scope)

From `awesome-gamedev-agent-skills/skills/`: unity (~11), unreal (~7), web-engines (~5: threejs/phaser/pixijs), other-engines (~9: roblox/bevy/defold/love2d/pygame/ebitengine), `godot-csharp` (C#, not GDScript), workflows (`steam-publish`, `itch-publish` — personal use, no store release), genres (no endless-runner skill), and disciplines not yet needed (audio-design, save-systems, game-ui-ux, procedural-gen, dialogue-systems, game-ai, camera-systems, level-design, physics-tuning, shader-programming). Total ~40 SKILL.md files found but not rows: none fit Godot 4 + GDScript + voxel/mobile/Android better than the recommended set above, and all Three.js/Unity/Unreal/web are explicitly out of scope.

## Risk summary

Only `pixelfx` is suspicious: it commands network fetches and writes outside the project (`git clone`, `curl ... | sh`, `irm ... | iex`, `npm i -g`) and urges public publishing to patch.gg (`pch publish`), which conflicts with the "personal use, no store release" rule. All Godot skills issue only read-only diagnostic CLI flags (`--headless`, `--export-pack`, `--print-fps`, `--disable-vsync`, `grep`) or local Python QA scripts; none write outside the project, none fetch from the network, and none tell the agent to ignore or override `AGENTS.md`.

## Shader / sky / pixelfx note

`shaders` and `sky` folders contain no agent skills. `pixelfx` is a JS library; per the rule, only its concepts may be reimplemented in Godot's Shading Language — never copy `src/fx/*.js` or engine-incompatible code (two buffers, ImageData, `Math.random`-free deterministic loops, palette ramp lookups, 4x4 Bayer dither map to Godot `shader_type spatial/canvas_item` uniforms and `COLOR`/`EMISSION` outputs).
