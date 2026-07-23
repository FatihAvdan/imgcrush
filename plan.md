# Implementation Plan: imgcrush Desktop App

## 1. Architecture Overview

```
┌─────────────────────────────────────────────────────────┐
│ Electron Main Process (electron/main.js)                │
│  • Window, native dialogs, custom media:// protocol     │
│  • IPC bridge; spawns & supervises worker               │
└───────┬──────────────────────────────┬──────────────────┘
        │ contextBridge (preload)      │ child_process.fork
        │                              │ (ELECTRON_RUN_AS_NODE)
┌───────▼──────────────┐    ┌──────────▼───────────────────┐
│ React Renderer (Vite)│    │ Worker (electron/worker.js)  │
│  • UI, state, i18n   │    │  • Pure Node → sharp ABI-safe│
│  • Never blocks      │    │  • Scan, thumbnails, compress│
└──────────────────────┘    └──────────┬───────────────────┘
                                       │ requires
                            ┌──────────▼───────────────────┐
                            │ engine/ (pure Node, no deps  │
                            │  except sharp + fs)          │
                            │  • Extracted from compress.js│
                            │  • Shared by CLI AND app     │
                            └──────────────────────────────┘
```

**Why a forked worker:** sharp runs under pure Node ABI (zero Electron rebuild risk) and heavy batch processing can never block the main process or UI. This directly satisfies "UI must remain responsive."

## 2. Directory Layout

```
imgcrush/
├── compress.js               # CLI entry — REFACTORED to thin wrapper (same flags/output)
├── package.json              # + deps & scripts (keep bin, keep "start")
├── engine/                   # NEW — extracted core (shared by CLI + app)
│   ├── index.js              # public API
│   ├── formats.js            # SUPPORTED_EXTENSIONS, format maps
│   ├── scan.js               # collectFiles → async, streaming-friendly
│   ├── compress.js           # compressImage (extended, behavior-preserving)
│   ├── presets.js            # UI quality presets
│   └── utils.js              # formatSize, getOutputFileName, …
├── electron/
│   ├── main.js               # window, dialogs, IPC, worker supervision
│   ├── preload.js            # contextBridge API (sandbox-safe)
│   ├── worker.js             # forked Node process running engine
│   └── protocol.js           # media:// secure file serving
├── src/                      # React renderer
│   ├── main.jsx, App.jsx
│   ├── i18n/{index.js, en.js, tr.js}
│   ├── store.js              # zustand: queue, settings, progress, screen
│   ├── components/           # DropZone, QueueGrid, QueueItem, SettingsPanel,
│   │                         # CompareModal, ProcessingBar, ResultsSummary,
│   │                         # ui/{Button,Slider,Toggle,Select,ProgressBar,Toast,EmptyState}
│   └── styles/tokens.css + app.css
├── scripts/
│   ├── dev.mjs               # vite + electron dev orchestration
│   └── make-fixtures.mjs     # generates test images via sharp
├── index.html                # Vite entry (with CSP meta)
└── vite.config.js
```

## 3. Phase 1 — Engine Extraction (no behavior change)

**Goal:** `compress.js` keeps identical CLI flags, Turkish output, and byte-identical results.

1. Move pure logic into `engine/` untouched: `SUPPORTED_EXTENSIONS` (jpg, jpeg, png, webp, avif, tiff, tif), `formatSize`, `getOutputFileName`, `collectFiles` (converted to `async`, same semantics: recursive keeps relative paths), `compressImage` (binary-search quality optimizer, resize heuristics with √-scale + 0.75× shrink loop, 200px floor, mozjpeg/effort-6/level-9 codec tuning, smart-skip-under-target, skip-existing, dry-run).
2. `compress.js` becomes: `parseArgs` → engine config → engine run → existing console rendering. `processInBatches` dead code is dropped (its logic lives in engine batch runner with `onProgress` callback).
3. **Additive extensions** to `compressImage` config (all default to current behavior):
   - `mode: 'targetSize' | 'quality'` — `'quality'` = single encode at fixed `quality` (skips binary search); CLI always uses `'targetSize'`
   - `maxWidth`, `maxHeight` — dimension clamp via `fit: 'inside'` (applied in addition to size-driven resize; `null` = off)
   - `preserveAspect` (default `true`; `false` = exact `fill` resize)
   - `compressionLevel` → PNG `compressionLevel`, WebP/AVIF `effort` (default: current tuned values)
   - Return value extended: `width, height, outWidth, outHeight, outputPath, format`
4. New engine functions for the app:
   - `scanImages(paths, {recursive})` — async; accepts mixed files+folders; streams batches
   - `readMetadataBatch` — dimensions with concurrency-limited lazy reads
   - `generateThumbnail(file, 160)` → webp buffer (for queue thumbs)
   - `previewImage(file, config)` → full pipeline to **buffer** (no disk write) for compare/preview stats
   - `processBatch(files, config, onEvent)` — existing concurrency batching, emits per-file events
5. **Presets** mapping onto existing engine (no duplicated logic):
   | Preset | Config |
   |---|---|
   | Maximum Quality | mode=quality, q=95, format=auto, no resize |
   | Balanced | mode=quality, q=82, max 2560px |
   | Small File Size | mode=targetSize, 100 KB *(= existing CLI default pipeline)* |
   | Web Optimized | format=webp, q=80, max 1920px |
   | Custom | user-controlled |

**Verification:** fixture images → run CLI before refactor (baseline outputs), run after → `diff` results must match.

## 4. Phase 2 — Electron Shell

**`main.js`**
- Window 1280×840 (min 960×640), `titleBarStyle: 'hiddenInset'` on macOS, `contextIsolation: true`, `sandbox: true`, `nodeIntegration: false`
- Registers `media://` privileged protocol (serves originals, generated thumbnails, preview outputs; restricted to user-approved roots + cache dir)
- IPC handlers (all payload-validated):
  - `dialog:selectFiles` (format-filtered multi-select), `dialog:selectFolder`, `dialog:selectOutputDir`
  - `scan:start` → forks worker scan → streams `{items[], done}` batches (~50/msg) to renderer
  - `thumb:generate` → lazy thumbnail queue → `media://thumb/…` URLs
  - `process:start {files, config}` / `process:cancel` → worker fork; per-file progress events forwarded; cancel = graceful stop message, kill fallback
  - `preview:generate {file, config}` → engine `previewImage` → writes to cache → stats + `media://` URL
  - `shell:openPath`, `shell:showItemInFolder` (Open output folder / reveal file)
- Dev mode loads `http://localhost:5173`; prod loads built `dist/` file

**`worker.js`** — message-driven: `{type:'scan'|'thumbs'|'process'|'preview'|'cancel'}`; uses engine; posts `{type:'progress', …}` events. Sharp runs here only.

**`preload.js`** — exposes typed `window.imgcrush.*` API (dialogs, scan, process, preview, thumbs, shell, event subscribe/unsubscribe).

## 5. Phase 3 — React UI

**State:** zustand store — `items` (Map by id: path, name, dims, size, thumb, status, result, error), `settings`, `progress`, `screen` (`dashboard → queue → results`), `compareItemId`.

**Screens & components:**

1. **Dashboard (empty state)** — large animated drop zone ("Drop images or folders here"), buttons: *Add Images*, *Add Folder*, formats hint. Folder drops detected via `webkitGetAsEntry`; all dropped paths sent to main for stat+scan (no uploads — real paths, so 1.8 GB batches cost nothing to load).
2. **Queue screen** — responsive thumbnail grid (native `content-visibility: auto` for 100s of items, no virtualization dep). Each card: thumbnail, name, dimensions, original size, status badge, output format chip, compressed size + saved % (after preview/processing), hover actions: *Remove*, *Preview/Compare*. Settings sidebar (right) + sticky bottom action bar: output folder picker, totals, **Optimize N Images** button.
3. **SettingsPanel** — preset selector (5 presets), max width/height numeric inputs, preserve-aspect toggle, format dropdown (Auto/JPG/PNG/WebP/AVIF), quality slider (1–100) *or* target-size input depending on mode, compression-level slider, recursive toggle. Beginner-friendly labels + tooltips; maps 1:1 to engine config.
4. **CompareModal** — three modes: **Side-by-side**, **Split slider** (pointer-drag divider, rAF-smooth, clip-path technique), **Toggle**. Info bar on both panes: dimensions, file size, format; header shows "Saved: 85.7%". Source = real processed buffer (preview engine), original via `media://`.
5. **Processing state** — overall progress bar, `Processed: 47/120`, current file, running totals (original Σ → processed Σ, saved %), per-item live status spinners, **Cancel** button. All via worker events — UI never blocks.
6. **Results screen** — summary cards: total/success/failed, `1.8 GB → 420 MB`, `76.6% saved`, avg compression; actions: *Open Output Folder*, *View Images* (filterable list), *Retry Failed*, *Process More*.
7. **Polish** — dark-first design tokens (CSS custom properties, light theme included, follows OS), SF-style typography, 150–250ms transitions, skeleton loading states, toasts, React error boundary, empty states, drag-over highlight.

**i18n:** tiny custom context (`t(key)`), `en.js` + `tr.js` dictionaries (~80 keys), header toggle, default from `app.getLocale()`.

## 6. Dependencies & Scripts

Add: `react`, `react-dom`, `zustand` (runtime); `electron`, `vite`, `@vitejs/plugin-react` (dev). Keep `sharp` as the only engine dep.

```json
"start": "node compress.js",        // CLI — unchanged
"dev": "node scripts/dev.mjs",      // vite + electron with HMR
"build": "vite build",
"app": "electron ."                 // run built app
```

## 7. Phases & Verification

| Phase | Work | Verification |
|---|---|---|
| **1. Engine** | Extract + extend, CLI wrapper | `make-fixtures` → CLI baseline `diff` after refactor: identical outputs; smoke tests for new options |
| **2. Shell** | Electron main/preload/worker/protocol/IPC | Launch app, IPC smoke test, scan/preview/process/cancel via console |
| **3. UI** | All screens/components/i18n/themes | Walk every flow with fixtures: single, multi, folder, drag-drop, all presets, 3 compare modes, cancel, retry-failed (corrupt fixture) |
| **4. Polish** | Big-folder test (200 generated images), error/empty/loading states, README update | Full pass: CLI regression + app flows; totals math spot-check |

**Explicitly preserved:** all CLI flags & Turkish CLI output, all 7 formats, binary-search optimizer, smart-skip, recursive mode, dry-run. No existing logic is deleted — only relocated.

**Out of scope (offer as follow-up):** `.dmg`/`.app` packaging via electron-builder.
