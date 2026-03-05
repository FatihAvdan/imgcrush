#!/usr/bin/env node

const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

// ==================== VARSAYILAN AYARLAR ====================
const DEFAULT_MAX_SIZE_KB = 100;
const DEFAULT_CONCURRENCY = 4;
const SUPPORTED_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif', '.tiff', '.tif']);
const VERSION = '1.0.0';
// =============================================================

// ==================== RENK KODLARI ==========================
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
// =============================================================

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
    ${c.cyan}-s, --max-size <KB>${c.reset}      Max file size in KB (default: ${DEFAULT_MAX_SIZE_KB})
    ${c.cyan}-c, --concurrency <N>${c.reset}    Parallel processing count (default: ${DEFAULT_CONCURRENCY})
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
        maxSizeKB: DEFAULT_MAX_SIZE_KB,
        concurrency: DEFAULT_CONCURRENCY,
        recursive: false,
        format: 'auto',
        minQuality: 10,
        skipExisting: false,
        dryRun: false,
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

function formatSize(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function progressBar(current, total, width = 30) {
    const pct = total > 0 ? current / total : 0;
    const filled = Math.round(width * pct);
    const empty = width - filled;
    const bar = '█'.repeat(filled) + '░'.repeat(empty);
    return `${c.cyan}${bar}${c.reset} ${c.bold}${Math.round(pct * 100)}%${c.reset} (${current}/${total})`;
}

/**
 * Klasördeki tüm desteklenen dosyaları topla
 */
function collectFiles(dir, recursive, basePath = dir) {
    const results = [];

    if (!fs.existsSync(dir)) {
        console.error(`${c.red}❌ Klasör bulunamadı: ${dir}${c.reset}`);
        process.exit(1);
    }

    const entries = fs.readdirSync(dir, { withFileTypes: true });

    for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        const relativePath = path.relative(basePath, fullPath);

        if (entry.isDirectory() && recursive) {
            results.push(...collectFiles(fullPath, recursive, basePath));
        } else if (entry.isFile()) {
            const ext = path.extname(entry.name).toLowerCase();
            if (SUPPORTED_EXTENSIONS.has(ext)) {
                results.push({
                    fullPath,
                    relativePath,
                    name: entry.name,
                    size: fs.statSync(fullPath).size,
                });
            }
        }
    }

    return results;
}

/**
 * Çıktı dosya adını belirle (format dönüşümü varsa uzantıyı değiştir)
 */
function getOutputFileName(fileName, format) {
    if (format === 'auto') return fileName;

    const ext = path.extname(fileName);
    const baseName = fileName.slice(0, -ext.length);

    switch (format) {
        case 'jpg': return `${baseName}.jpg`;
        case 'png': return `${baseName}.png`;
        case 'webp': return `${baseName}.webp`;
        case 'avif': return `${baseName}.avif`;
        default: return fileName;
    }
}

/**
 * Binary search ile optimal kaliteyi bularak sıkıştırma
 */
async function compressImage(file, config) {
    const { fullPath, relativePath, name, size: originalSize } = file;
    const maxSizeBytes = config.maxSizeKB * 1024;

    // Çıktı yolunu hesapla
    const outputFileName = getOutputFileName(relativePath, config.format);
    const outputPath = path.join(config.outputDir, outputFileName);

    // Çıktı klasörü oluştur (recursive modda alt klasörler olabilir)
    const outputFolder = path.dirname(outputPath);
    if (!fs.existsSync(outputFolder)) {
        fs.mkdirSync(outputFolder, { recursive: true });
    }

    // Skip existing
    if (config.skipExisting && fs.existsSync(outputPath)) {
        return { status: 'existing', originalSize, newSize: 0, file: name };
    }

    // Zaten hedef boyutun altındaysa kopyala
    if (originalSize <= maxSizeBytes && config.format === 'auto') {
        if (!config.dryRun) {
            fs.copyFileSync(fullPath, outputPath);
        }
        return { status: 'skipped', originalSize, newSize: originalSize, file: name };
    }

    if (config.dryRun) {
        return { status: 'would-process', originalSize, newSize: 0, file: name };
    }

    const ext = path.extname(name).toLowerCase();
    const metadata = await sharp(fullPath).metadata();
    const { width, height } = metadata;

    // Çıktı formatını belirle — auto modda orijinal format korunur
    let outputFormat = config.format;
    if (outputFormat === 'auto') {
        switch (ext) {
            case '.png': outputFormat = 'png'; break;
            case '.webp': outputFormat = 'webp'; break;
            case '.avif': outputFormat = 'avif'; break;
            default: outputFormat = 'jpg'; break;
        }
    }

    // Boyut tahmin ile resize stratejisi
    let resizeWidth = width;
    let resizeHeight = height;

    if (originalSize > maxSizeBytes * 10) {
        const scaleFactor = Math.min(1, Math.sqrt(maxSizeBytes / originalSize) * 2.5);
        resizeWidth = Math.round(width * scaleFactor);
        resizeHeight = Math.round(height * scaleFactor);
    } else if (originalSize > maxSizeBytes * 3) {
        const scaleFactor = Math.min(1, Math.sqrt(maxSizeBytes / originalSize) * 3);
        resizeWidth = Math.round(width * scaleFactor);
        resizeHeight = Math.round(height * scaleFactor);
    }

    resizeWidth = Math.max(resizeWidth, 200);
    resizeHeight = Math.max(resizeHeight, 200);

    const minQuality = config.minQuality;

    // Codec ayarları
    function applyFormat(pipeline, quality) {
        switch (outputFormat) {
            case 'jpg':
            case 'jpeg':
                return pipeline.jpeg({ quality, mozjpeg: true });
            case 'png':
                return pipeline.png({ quality, compressionLevel: 9, effort: 10 });
            case 'webp':
                return pipeline.webp({ quality, effort: 6 });
            case 'avif':
                return pipeline.avif({ quality, effort: 6 });
            default:
                return pipeline.jpeg({ quality, mozjpeg: true });
        }
    }

    // İlk deneme — en düşük kalite
    let pipeline = sharp(fullPath).resize(resizeWidth, resizeHeight, {
        fit: 'inside', withoutEnlargement: true
    });
    let testBuffer = await applyFormat(pipeline, minQuality).toBuffer();

    // Hala büyükse daha fazla küçült
    while (testBuffer.length > maxSizeBytes && resizeWidth > 200) {
        resizeWidth = Math.round(resizeWidth * 0.75);
        resizeHeight = Math.round(resizeHeight * 0.75);
        resizeWidth = Math.max(resizeWidth, 200);
        resizeHeight = Math.max(resizeHeight, 200);

        pipeline = sharp(fullPath).resize(resizeWidth, resizeHeight, {
            fit: 'inside', withoutEnlargement: true
        });
        testBuffer = await applyFormat(pipeline, minQuality).toBuffer();
    }

    let bestBuffer = testBuffer;
    let bestQuality = minQuality;

    if (testBuffer.length <= maxSizeBytes) {
        // Binary search — en yüksek kaliteyi bul
        let lo = minQuality;
        let hi = 95;

        while (lo <= hi) {
            const mid = Math.floor((lo + hi) / 2);

            pipeline = sharp(fullPath).resize(resizeWidth, resizeHeight, {
                fit: 'inside', withoutEnlargement: true
            });
            const buffer = await applyFormat(pipeline, mid).toBuffer();

            if (buffer.length <= maxSizeBytes) {
                bestBuffer = buffer;
                bestQuality = mid;
                lo = mid + 1;
            } else {
                hi = mid - 1;
            }
        }
    }

    let finalOutputPath = outputPath;

    fs.writeFileSync(finalOutputPath, bestBuffer);

    const newSize = bestBuffer.length;
    const finalMeta = await sharp(bestBuffer).metadata();

    return {
        status: 'compressed',
        originalSize,
        newSize,
        file: name,
        quality: bestQuality,
        dimensions: `${width}x${height} → ${finalMeta.width}x${finalMeta.height}`,
    };
}

async function processInBatches(files, config) {
    const results = [];
    let completed = 0;

    for (let i = 0; i < files.length; i += config.concurrency) {
        const batch = files.slice(i, i + config.concurrency);
        const batchResults = await Promise.all(
            batch.map(file =>
                compressImage(file, config).catch(err => {
                    return { status: 'error', originalSize: file.size, newSize: 0, file: file.name, error: err.message };
                })
            )
        );

        for (const result of batchResults) {
            completed++;

            const pct = Math.round((completed / files.length) * 100);
            const prefix = `  [${String(completed).padStart(String(files.length).length)}/${files.length}]`;

            switch (result.status) {
                case 'skipped':
                    console.log(`${prefix} ${c.green}✅${c.reset} ${result.file} — ${c.dim}${formatSize(result.originalSize)} (zaten hedef altında)${c.reset}`);
                    break;
                case 'existing':
                    console.log(`${prefix} ${c.yellow}⏭️${c.reset}  ${result.file} — ${c.dim}(zaten mevcut, atlandı)${c.reset}`);
                    break;
                case 'would-process':
                    console.log(`${prefix} ${c.blue}🔍${c.reset} ${result.file} — ${c.dim}${formatSize(result.originalSize)} (işlenecek)${c.reset}`);
                    break;
                case 'compressed': {
                    const reduction = ((1 - result.newSize / result.originalSize) * 100).toFixed(1);
                    console.log(`${prefix} ${c.magenta}🔧${c.reset} ${result.file} — ${formatSize(result.originalSize)} → ${c.green}${formatSize(result.newSize)}${c.reset} ${c.dim}(-%${reduction} | Q:${result.quality} | ${result.dimensions})${c.reset}`);
                    break;
                }
                case 'error':
                    console.log(`${prefix} ${c.red}❌${c.reset} ${result.file} — ${c.red}${result.error}${c.reset}`);
                    break;
            }
        }

        // Alt satırda progress bar
        process.stdout.write(`\r  ${progressBar(completed, files.length)}`);
        if (completed < files.length) process.stdout.write('\n');
    }
    process.stdout.write('\n');

    return results.concat(
        ...Array.from({ length: Math.ceil(files.length / config.concurrency) }, (_, idx) => {
            const batch = files.slice(idx * config.concurrency, (idx + 1) * config.concurrency);
            return batch; // Already processed above
        })
    );
}

async function main() {
    const config = parseArgs(process.argv);

    console.log('');
    console.log(`${c.bold}${c.cyan}  ╔══════════════════════════════════════════════════════════╗${c.reset}`);
    console.log(`${c.bold}${c.cyan}  ║           📸  imgcrush v${VERSION}                          ║${c.reset}`);
    console.log(`${c.bold}${c.cyan}  ║         Squoosh-quality image compression                ║${c.reset}`);
    console.log(`${c.bold}${c.cyan}  ╚══════════════════════════════════════════════════════════╝${c.reset}`);
    console.log('');

    if (config.dryRun) {
        console.log(`  ${c.yellow}${c.bold}⚠️  DRY RUN — dosya yazılmayacak${c.reset}`);
        console.log('');
    }

    // Dosyaları topla
    const files = collectFiles(config.inputDir, config.recursive);

    if (files.length === 0) {
        console.log(`  ${c.yellow}⚠️  "${config.inputDir}" içinde desteklenen fotoğraf bulunamadı.${c.reset}`);
        console.log(`  ${c.dim}Desteklenen formatlar: ${[...SUPPORTED_EXTENSIONS].join(', ')}${c.reset}`);
        process.exit(0);
    }

    // Çıktı klasörünü oluştur
    if (!config.dryRun && !fs.existsSync(config.outputDir)) {
        fs.mkdirSync(config.outputDir, { recursive: true });
    }

    const totalOriginalSize = files.reduce((sum, f) => sum + f.size, 0);
    const alreadySmall = files.filter(f => f.size <= config.maxSizeKB * 1024).length;

    console.log(`  ${c.bold}📂 Input:${c.reset}        ${config.inputDir}`);
    console.log(`  ${c.bold}📂 Output:${c.reset}       ${config.outputDir}`);
    console.log(`  ${c.bold}📊 Dosya sayısı:${c.reset} ${files.length} fotoğraf (${formatSize(totalOriginalSize)})`);
    console.log(`  ${c.bold}🎯 Hedef:${c.reset}        Her dosya max ${c.green}${config.maxSizeKB} KB${c.reset}`);
    console.log(`  ${c.bold}📦 Format:${c.reset}       ${config.format === 'auto' ? 'otomatik (orijinal format korunur)' : config.format.toUpperCase()}`);
    console.log(`  ${c.bold}⚡ Paralel:${c.reset}      ${config.concurrency} işlem`);
    if (config.recursive) console.log(`  ${c.bold}📁 Recursive:${c.reset}   evet`);
    console.log(`  ${c.dim}  (${alreadySmall} dosya zaten hedef boyutun altında, atlanacak)${c.reset}`);
    console.log('');
    console.log(`  ${c.dim}${'─'.repeat(56)}${c.reset}`);
    console.log('');

    const startTime = Date.now();

    // İşlemi başlat — sonuçları doğrudan topla
    const results = [];
    let completed = 0;

    for (let i = 0; i < files.length; i += config.concurrency) {
        const batch = files.slice(i, i + config.concurrency);
        const batchResults = await Promise.all(
            batch.map(file =>
                compressImage(file, config).catch(err => ({
                    status: 'error', originalSize: file.size, newSize: 0, file: file.name, error: err.message
                }))
            )
        );

        for (const result of batchResults) {
            completed++;
            results.push(result);

            const prefix = `  [${String(completed).padStart(String(files.length).length)}/${files.length}]`;

            switch (result.status) {
                case 'skipped':
                    console.log(`${prefix} ${c.green}✅${c.reset} ${result.file} — ${c.dim}${formatSize(result.originalSize)} (hedef altında)${c.reset}`);
                    break;
                case 'existing':
                    console.log(`${prefix} ${c.yellow}⏭️${c.reset}  ${result.file} — ${c.dim}(zaten mevcut, atlandı)${c.reset}`);
                    break;
                case 'would-process':
                    console.log(`${prefix} ${c.blue}🔍${c.reset} ${result.file} — ${c.dim}${formatSize(result.originalSize)} (işlenecek)${c.reset}`);
                    break;
                case 'compressed': {
                    const reduction = ((1 - result.newSize / result.originalSize) * 100).toFixed(1);
                    console.log(`${prefix} ${c.magenta}🔧${c.reset} ${result.file} — ${formatSize(result.originalSize)} → ${c.green}${formatSize(result.newSize)}${c.reset} ${c.dim}(-%${reduction} | Q:${result.quality} | ${result.dimensions})${c.reset}`);
                    break;
                }
                case 'error':
                    console.log(`${prefix} ${c.red}❌${c.reset} ${result.file} — ${c.red}${result.error}${c.reset}`);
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
    console.log(`  ${c.dim}${'─'.repeat(56)}${c.reset}`);
    console.log('');
    console.log(`${c.bold}${c.cyan}  ╔══════════════════════════════════════════════════════════╗${c.reset}`);
    console.log(`${c.bold}${c.cyan}  ║                      📊 SONUÇLAR                        ║${c.reset}`);
    console.log(`${c.bold}${c.cyan}  ╚══════════════════════════════════════════════════════════╝${c.reset}`);

    if (config.dryRun) {
        console.log(`  ${c.bold}📁 Toplam dosya:${c.reset}        ${files.length}`);
        console.log(`  ${c.bold}🔍 İşlenecek:${c.reset}          ${wouldCount}`);
        console.log(`  ${c.bold}⏭️  Atlanacak (<${config.maxSizeKB}KB):${c.reset}  ${skippedCount}`);
        console.log(`  ${c.bold}📦 Toplam boyut:${c.reset}        ${formatSize(totalOriginal)}`);
    } else {
        console.log(`  ${c.bold}📁 Toplam dosya:${c.reset}        ${files.length}`);
        console.log(`  ${c.bold}🔧 Sıkıştırılan:${c.reset}       ${c.green}${compressedCount}${c.reset}`);
        console.log(`  ${c.bold}⏭️  Atlanan (<${config.maxSizeKB}KB):${c.reset}    ${skippedCount}`);
        if (existingCount > 0) console.log(`  ${c.bold}📄 Zaten mevcut:${c.reset}       ${existingCount}`);
        if (errorCount > 0) console.log(`  ${c.bold}${c.red}❌ Hatalı:${c.reset}             ${errorCount}`);
        console.log(`  ${c.bold}📦 Önce:${c.reset}               ${formatSize(totalOriginal)}`);
        console.log(`  ${c.bold}📦 Sonra:${c.reset}              ${c.green}${formatSize(totalNew)}${c.reset}`);
        if (totalOriginal > 0) {
            const savedPct = ((1 - totalNew / totalOriginal) * 100).toFixed(1);
            console.log(`  ${c.bold}💾 Tasarruf:${c.reset}           ${c.green}${formatSize(totalOriginal - totalNew)}${c.reset} ${c.dim}(-%${savedPct})${c.reset}`);
        }
        console.log(`  ${c.bold}⏱️  Süre:${c.reset}              ${elapsed} saniye`);
        console.log(`  ${c.bold}📂 Çıktı:${c.reset}              ${config.outputDir}`);
    }

    console.log('');

    if (errorCount > 0) process.exit(1);
}

main().catch(err => {
    console.error(`${c.red}Kritik hata: ${err.message}${c.reset}`);
    process.exit(1);
});
