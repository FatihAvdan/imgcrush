# imgcrush

Squoosh-quality image compressor — CLI + Desktop App. Bulk resize & compress images to a target file size using Sharp.

## Features

- **Desktop GUI** (Electron + React) with sidebar navigation
  - **Single Image** — one-click compression with before/after split-view comparison (Upscayl-inspired)
  - **Batch Process** — bulk compress entire folders with grid preview, progress tracking
  - **Conversion History** — persistent session log with stats and output folder access
- **CLI** — `imgcrush <input> <output>` for scripting and automation
- **Flexible resize modes**: original, fit within limits, percentage scale
- **Target file size mode** — binary search quality to hit exact KB targets
- **Quality mode** — fixed quality with optional dimension clamping
- **Lossless compression** for WebP, AVIF, and PNG
- **File naming control**: suffix, prefix, or overwrite original
- **Multi-format output**: JPEG (mozjpeg), PNG, WebP, AVIF with adjustable effort
- **Light/Dark theme** support with CSS custom properties
- **Turkish & English** i18n
- **Subfolder recursion** for batch operations

## Install

```bash
npm install
```

## Development

```bash
npm run dev        # Start Vite + Electron in development mode
npm run build      # Bundle the renderer
npm run app        # Run production Electron app
```

## CLI Usage

```bash
imgcrush ./photos ./compressed [options]
```

### Options

| Flag | Description | Default |
|---|---|---|
| `-s, --max-size <KB>` | Max file size in KB | 100 |
| `-f, --format <fmt>` | Output format: jpg, png, webp, avif | auto |
| `-q, --min-quality <N>` | Minimum quality 1-100 | 10 |
| `-c, --concurrency <N>` | Parallel processing count | 4 |
| `-r, --recursive` | Process subfolders | false |
| `--skip-existing` | Skip files already in output | false |
| `--dry-run` | Preview without writing | false |

## Tech Stack

- **Engine**: Sharp (libvips) for image processing
- **Desktop**: Electron + React 19 + Vite + Zustand
- **CLI**: Node.js with terminal progress display
