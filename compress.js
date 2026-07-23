#!/usr/bin/env node

const sharp = require('sharp');
const fs = require('fs');
const path = require('path');
const engine = require('./engine');

const VERSION = '1.0.0';

const c = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
  white: '\x1b[37m',
  bgBlue: '\x1b[44m',
  bgMagenta: '\x1b[45m',
};

function showHelp() {
  console.log(`
${c.bold}${c.cyan}  ╔══════════════════════════════════════════════════════════╗
  ║           📸  imgcrush — Image Compressor              ║
  ║         Squoosh-quality compression via Sharp           ║
  ╚══════════════════════════════════════════════════════════╝${c.reset}

${c.bold}  USAGE:${c.reset}
    ${c.green}imgcrush${c.reset} ${c.yellow}<input-folder>${c.reset} ${c.yellow}<output-folder>${c.reset} [options]

${c.bold}  ARGUMENTS:${c.reset}
    ${c.yellow}<input-folder>${c.reset}     Source folder containing images
    ${c.yellow}<output-folder>${c.reset}    Destination folder for compressed images

${c.bold}  OPTIONS:${c.reset}
    ${c.cyan}-s, --max-size <KB>${c.reset}      Max file size in KB (default: ${engine.DEFAULT_MAX_SIZE_KB})
    ${c.cyan}-c, --concurrency <N>${c.reset}    Parallel processing count (default: ${engine.DEFAULT_CONCURRENCY})
    ${c.cyan}-r, --recursive${c.reset}           Process subfolders recursively
    ${c.cyan}-f, --format <fmt>${c.reset}        Force output format: jpg, png, webp, avif (default: auto)
    ${c.cyan}-q, --min-quality <N>${c.reset}     Minimum quality threshold 1-100 (default: 10)
    ${c.cyan}    --skip-existing${c.reset}       Skip files that already exist in output
    ${c.cyan}    --dry-run${c.reset}             Preview what would be processed without writing
    ${c.cyan}-v, --version${c.reset}             Show version number
    ${c.cyan}-h, --help${c.reset}                Show this help message

${c.bold}  EXAMPLES:${c.reset}
    ${c.dim}# Basic usage${c.reset}
    ${c.green}imgcrush${c.reset} ./photos ./compressed

    ${c.dim}# Compress to max 50KB with WebP output${c.reset}
    ${c.green}imgcrush${c.reset} ./photos ./compressed -s 50 -f webp

    ${c.dim}# Process recursively with 8 threads${c.reset}
    ${c.green}imgcrush${c.reset} ./photos ./compressed -r -c 8

    ${c.dim}# Dry run to preview${c.reset}
    ${c.green}imgcrush${c.reset} ./photos ./compressed --dry-run
`);
}

function parseArgs(argv) {
  const args = argv.slice(2);
  const config = {
    inputDir: null,
    outputDir: null,
    maxSizeKB: engine.DEFAULT_MAX_SIZE_KB,
    concurrency: engine.DEFAULT_CONCURRENCY,
    recursive: false,
    format: 'auto',
    minQuality: 10,
    skipExisting: false,
    dryRun: false,
    mode: 'targetSize',
  };

  const positional = [];

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];

    switch (arg) {
      case '-h':
      case '--help':
        showHelp();
        process.exit(0);
      case '-v':
      case '--version':
        console.log(`imgcrush v${VERSION}`);
        process.exit(0);
      case '-s':
      case '--max-size':
        config.maxSizeKB = parseInt(args[++i], 10);
        if (isNaN(config.maxSizeKB) || config.maxSizeKB <= 0) {
          console.error(`${c.red}❌ Geçersiz max-size değeri.${c.reset}`);
          process.exit(1);
        }
        break;
      case '-c':
      case '--concurrency':
        config.concurrency = parseInt(args[++i], 10);
        if (isNaN(config.concurrency) || config.concurrency <= 0) {
          console.error(`${c.red}❌ Geçersiz concurrency değeri.${c.reset}`);
          process.exit(1);
        }
        break;
      case '-r':
      case '--recursive':
        config.recursive = true;
        break;
      case '-f':
      case '--format':
        config.format = args[++i]?.toLowerCase();
        if (!['jpg', 'jpeg', 'png', 'webp', 'avif', 'auto'].includes(config.format)) {
          console.error(`${c.red}❌ Desteklenmeyen format: ${config.format}. Desteklenen: jpg, png, webp, avif${c.reset}`);
          process.exit(1);
        }
        if (config.format === 'jpeg') config.format = 'jpg';
        break;
      case '-q':
      case '--min-quality':
        config.minQuality = parseInt(args[++i], 10);
        if (isNaN(config.minQuality) || config.minQuality < 1 || config.minQuality > 100) {
          console.error(`${c.red}❌ min-quality 1-100 arası olmalı.${c.reset}`);
          process.exit(1);
        }
        break;
      case '--skip-existing':
        config.skipExisting = true;
        break;
      case '--dry-run':
        config.dryRun = true;
        break;
      default:
        if (arg.startsWith('-')) {
          console.error(`${c.red}❌ Bilinmeyen parametre: ${arg}${c.reset}`);
          console.error(`${c.dim}Yardım için: imgcrush --help${c.reset}`);
          process.exit(1);
        }
        positional.push(arg);
    }
  }

  if (positional.length < 2) {
    if (positional.length === 0) {
      showHelp();
      process.exit(0);
    }
    console.error(`${c.red}❌ Input ve output klasörleri belirtilmeli.${c.reset}`);
    console.error(`${c.dim}Kullanım: imgcrush <input-folder> <output-folder> [options]${c.reset}`);
    process.exit(1);
  }

  config.inputDir = path.resolve(positional[0]);
  config.outputDir = path.resolve(positional[1]);

  return config;
}

function progressBar(current, total, width = 30) {
  const pct = total > 0 ? current / total : 0;
  const filled = Math.round(width * pct);
  const empty = width - filled;
  const bar = '\u2588'.repeat(filled) + '\u2591'.repeat(empty);
  return `${c.cyan}${bar}${c.reset} ${c.bold}${Math.round(pct * 100)}%${c.reset} (${current}/${total})`;
}

async function main() {
  const config = parseArgs(process.argv);

  console.log('');
  console.log(`${c.bold}${c.cyan}  \u2554\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2557${c.reset}`);
  console.log(`${c.bold}${c.cyan}  \u2551           \uD83D\uDCF8  imgcrush v${VERSION}                          \u2551${c.reset}`);
  console.log(`${c.bold}${c.cyan}  \u2551         Squoosh-quality image compression                \u2551${c.reset}`);
  console.log(`${c.bold}${c.cyan}  \u255A\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u255D${c.reset}`);
  console.log('');

  if (config.dryRun) {
    console.log(`  ${c.yellow}${c.bold}\u26A0\uFE0F  DRY RUN \u2014 dosya yaz\u0131lmayacak${c.reset}`);
    console.log('');
  }

  const files = await engine.collectFiles(config.inputDir, config.recursive);

  if (files.length === 0) {
    console.log(`  ${c.yellow}\u26A0\uFE0F  "${config.inputDir}" i\u00E7inde desteklenen foto\u011Fraf bulunamad\u0131.${c.reset}`);
    console.log(`  ${c.dim}Desteklenen formatlar: ${[...engine.SUPPORTED_EXTENSIONS].join(', ')}${c.reset}`);
    process.exit(0);
  }

  if (!config.dryRun && !fs.existsSync(config.outputDir)) {
    fs.mkdirSync(config.outputDir, { recursive: true });
  }

  const totalOriginalSize = files.reduce((sum, f) => sum + f.size, 0);
  const alreadySmall = files.filter(f => f.size <= config.maxSizeKB * 1024).length;

  console.log(`  ${c.bold}\uD83D\uDCC2 Input:${c.reset}        ${config.inputDir}`);
  console.log(`  ${c.bold}\uD83D\uDCC2 Output:${c.reset}       ${config.outputDir}`);
  console.log(`  ${c.bold}\uD83D\uDCCA Dosya say\u0131s\u0131:${c.reset} ${files.length} foto\u011Fraf (${engine.formatSize(totalOriginalSize)})`);
  console.log(`  ${c.bold}\uD83C\uDFAF Hedef:${c.reset}        Her dosya max ${c.green}${config.maxSizeKB} KB${c.reset}`);
  console.log(`  ${c.bold}\uD83D\uDCE6 Format:${c.reset}       ${config.format === 'auto' ? 'otomatik (orijinal format korunur)' : config.format.toUpperCase()}`);
  console.log(`  ${c.bold}\u26A1 Paralel:${c.reset}      ${config.concurrency} i\u015Flem`);
  if (config.recursive) console.log(`  ${c.bold}\uD83D\uDCC1 Recursive:${c.reset}   evet`);
  console.log(`  ${c.dim}  (${alreadySmall} dosya zaten hedef boyutun alt\u0131nda, atlanacak)${c.reset}`);
  console.log('');
  console.log(`  ${c.dim}${'\u2500'.repeat(56)}${c.reset}`);
  console.log('');

  const startTime = Date.now();
  const results = [];
  let completed = 0;

  for (let i = 0; i < files.length; i += config.concurrency) {
    const batch = files.slice(i, i + config.concurrency);
    const batchResults = await Promise.all(
      batch.map(file =>
        engine.compressImage(file, config).catch(err => ({
          status: 'error',
          originalSize: file.size,
          newSize: 0,
          file: file.name,
          error: err.message,
          width: 0,
          height: 0,
          outWidth: 0,
          outHeight: 0,
          outputPath: '',
          format: config.format || 'auto',
        }))
      )
    );

    for (const result of batchResults) {
      completed++;
      results.push(result);

      const prefix = `  [${String(completed).padStart(String(files.length).length)}/${files.length}]`;

      switch (result.status) {
        case 'skipped':
          console.log(`${prefix} ${c.green}\u2705${c.reset} ${result.file} \u2014 ${c.dim}${engine.formatSize(result.originalSize)} (hedef alt\u0131nda)${c.reset}`);
          break;
        case 'existing':
          console.log(`${prefix} ${c.yellow}\u23ED\uFE0F${c.reset}  ${result.file} \u2014 ${c.dim}(zaten mevcut, atland\u0131)${c.reset}`);
          break;
        case 'would-process':
          console.log(`${prefix} ${c.blue}\uD83D\uDD0D${c.reset} ${result.file} \u2014 ${c.dim}${engine.formatSize(result.originalSize)} (i\u015Flenecek)${c.reset}`);
          break;
        case 'compressed': {
          const reduction = ((1 - result.newSize / result.originalSize) * 100).toFixed(1);
          console.log(`${prefix} ${c.magenta}\uD83D\uDD27${c.reset} ${result.file} \u2014 ${engine.formatSize(result.originalSize)} \u2192 ${c.green}${engine.formatSize(result.newSize)}${c.reset} ${c.dim}(-%${reduction} | Q:${result.quality} | ${result.dimensions})${c.reset}`);
          break;
        }
        case 'error':
          console.log(`${prefix} ${c.red}\u274C${c.reset} ${result.file} \u2014 ${c.red}${result.error}${c.reset}`);
          break;
      }
    }
  }

  const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
  const totalOriginal = results.reduce((sum, r) => sum + (r.originalSize || 0), 0);
  const totalNew = results.reduce((sum, r) => sum + (r.newSize || 0), 0);
  const compressedCount = results.filter(r => r.status === 'compressed').length;
  const skippedCount = results.filter(r => r.status === 'skipped').length;
  const existingCount = results.filter(r => r.status === 'existing').length;
  const errorCount = results.filter(r => r.status === 'error').length;
  const wouldCount = results.filter(r => r.status === 'would-process').length;

  console.log('');
  console.log(`  ${c.dim}${'\u2500'.repeat(56)}${c.reset}`);
  console.log('');
  console.log(`${c.bold}${c.cyan}  \u2554\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2557${c.reset}`);
  console.log(`${c.bold}${c.cyan}  \u2551                      \uD83D\uDCCA SONU\u00C7LAR                        \u2551${c.reset}`);
  console.log(`${c.bold}${c.cyan}  \u255A\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u255D${c.reset}`);

  if (config.dryRun) {
    console.log(`  ${c.bold}\uD83D\uDCC1 Toplam dosya:${c.reset}        ${files.length}`);
    console.log(`  ${c.bold}\uD83D\uDD0D \u0130\u015Flenecek:${c.reset}          ${wouldCount}`);
    console.log(`  ${c.bold}\u23ED\uFE0F  Atlanacak (<${config.maxSizeKB}KB):${c.reset}  ${skippedCount}`);
    console.log(`  ${c.bold}\uD83D\uDCE6 Toplam boyut:${c.reset}        ${engine.formatSize(totalOriginal)}`);
  } else {
    console.log(`  ${c.bold}\uD83D\uDCC1 Toplam dosya:${c.reset}        ${files.length}`);
    console.log(`  ${c.bold}\uD83D\uDD27 S\u0131k\u0131\u015Ft\u0131r\u0131lan:${c.reset}       ${c.green}${compressedCount}${c.reset}`);
    console.log(`  ${c.bold}\u23ED\uFE0F  Atlanan (<${config.maxSizeKB}KB):${c.reset}    ${skippedCount}`);
    if (existingCount > 0) console.log(`  ${c.bold}\uD83D\uDCC4 Zaten mevcut:${c.reset}       ${existingCount}`);
    if (errorCount > 0) console.log(`  ${c.bold}${c.red}\u274C Hatal\u0131:${c.reset}             ${errorCount}`);
    console.log(`  ${c.bold}\uD83D\uDCE6 \u00D6nce:${c.reset}               ${engine.formatSize(totalOriginal)}`);
    console.log(`  ${c.bold}\uD83D\uDCE6 Sonra:${c.reset}              ${c.green}${engine.formatSize(totalNew)}${c.reset}`);
    if (totalOriginal > 0) {
      const savedPct = ((1 - totalNew / totalOriginal) * 100).toFixed(1);
      console.log(`  ${c.bold}\uD83D\uDCBE Tasarruf:${c.reset}           ${c.green}${engine.formatSize(totalOriginal - totalNew)}${c.reset} ${c.dim}(-%${savedPct})${c.reset}`);
    }
    console.log(`  ${c.bold}\u23F1\uFE0F  S\u00FCre:${c.reset}              ${elapsed} saniye`);
    console.log(`  ${c.bold}\uD83D\uDCC2 \u00C7\u0131kt\u0131:${c.reset}              ${config.outputDir}`);
  }

  console.log('');

  if (errorCount > 0) process.exit(1);
}

main().catch(err => {
  console.error(`${c.red}Kritik hata: ${err.message}${c.reset}`);
  process.exit(1);
});
