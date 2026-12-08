# Toolchain — Village Run

Pinned engine: **Godot 4.7.2** (`4.7.2.stable.official.ed1daf0bf`).
Language: GDScript 2.0, static typing everywhere. No Godot 3 APIs.

## Version check results

| Tool | Command | Result |
|------|---------|--------|
| Godot | `$env:GODOT_BIN --version` | **GODOT_BIN not set.** Binary found at:<br>`C:\Users\SKEMA 3D DESIGN\AppData\Local\Microsoft\WinGet\Packages\GodotEngine.GodotEngine_Microsoft.Winget.Source_8wekyb3d8bbwe\Godot_v4.7.2-stable_win64.exe` → `4.7.2.stable.official.ed1daf0bf` |
| Java | `java -version` | openjdk 21.0.12.1 (Temurin LTS), 2026-08-18 — present |
| adb | `adb version` | **Not found.** `adb` is not on PATH |

## What you must install (I will not install it)

1. **Set `GODOT_BIN`** to the Godot executable above (or install Godot 4.7.2 and point `GODOT_BIN` at it). The console build (`..._win64_console.exe`) is usable for headless `--shot` / `--viewer` runs.
2. **Android SDK platform-tools** for `adb` (needed to build/deploy APKs and run on device). Without it, desktop only.

Renderer note: the project must work on both the Mobile and Compatibility renderers (switchable in `project.godot`).
