const sharp = require('sharp');
const fs = require('fs');
const path = require('path');
const { getExt, getFormatFromExt } = require('./formats');
const { getOutputFileName, getOutputPathFromSource, ensureDir, safeRename } = require('./utils');

const DEFAULT_MAX_SIZE_KB = 100;
const DEFAULT_MIN_QUALITY = 10;
const DEFAULT_CONCURRENCY = 4;

function clampDimensions(width, height, maxWidth, maxHeight) {
  if (!maxWidth && !maxHeight) return { width, height };

  let w = width;
  let h = height;

  if (maxWidth && w > maxWidth) {
    const ratio = maxWidth / w;
    w = maxWidth;
    h = Math.round(h * ratio);
  }

  if (maxHeight && h > maxHeight) {
    const ratio = maxHeight / h;
    h = maxHeight;
    w = Math.round(w * ratio);
  }

  return { width: w, height: h };
}

function applyFormat(pipeline, outputFormat, quality, compressionLevel, lossless) {
  switch (outputFormat) {
    case 'jpg':
    case 'jpeg':
      return pipeline.jpeg({ quality, mozjpeg: true });
    case 'png':
      if (lossless) {
        return pipeline.png({ compressionLevel: 9, effort: 10 });
      }
      return pipeline.png({
        quality,
        compressionLevel: compressionLevel || 9,
        effort: 10,
      });
    case 'webp':
      if (lossless) {
        return pipeline.webp({ lossless: true, effort: compressionLevel || 6 });
      }
      return pipeline.webp({ quality, effort: compressionLevel || 6 });
    case 'avif':
      if (lossless) {
        return pipeline.avif({ lossless: true, effort: compressionLevel || 6 });
      }
      return pipeline.avif({ quality, effort: compressionLevel || 6 });
    default:
      return pipeline.jpeg({ quality, mozjpeg: true });
  }
}

function getOutputFormat(config, ext) {
  if (config.format && config.format !== 'auto') return config.format;
  return getFormatFromExt('.' + ext);
}

function resolveOutputPath(file, config) {
  const { fullPath, relativePath, name } = file;
  const formatOpt = config.format || 'auto';
  const naming = config.naming || {};
  const ext = path.extname(name).toLowerCase();

  if (config.outputDir) {
    const outputFileName = getOutputFileName(relativePath, formatOpt, naming);
    return path.join(config.outputDir, outputFileName);
  }

  const nameOnly = path.basename(fullPath);
  return getOutputPathFromSource(fullPath, formatOpt, naming);
}

function calcResizeDimensions(origWidth, origHeight, config) {
  const { resizeMode, resizePercent = 50, maxWidth, maxHeight } = config;
  let w = origWidth;
  let h = origHeight;

  if (resizeMode === 'percent') {
    const pct = Math.min(Math.max(resizePercent, 5), 200) / 100;
    w = Math.round(origWidth * pct);
    h = Math.round(origHeight * pct);
  }

  if (resizeMode === 'fit' || !resizeMode || resizeMode === 'original') {
    const clamped = clampDimensions(w, h, maxWidth, maxHeight);
    w = clamped.width;
    h = clamped.height;
  }

  return { width: Math.max(w, 1), height: Math.max(h, 1) };
}

function calcResizeHeuristic(originalSize, maxSizeBytes, width, height) {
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

  return { resizeWidth, resizeHeight };
}

function buildSizeConfig(config) {
  const {
    maxSizeKB = DEFAULT_MAX_SIZE_KB,
    minQuality = DEFAULT_MIN_QUALITY,
    format: formatOpt = 'auto',
    quality: fixedQuality,
    maxWidth,
    maxHeight,
    preserveAspect = true,
    compressionLevel,
    lossless = false,
    resizeMode,
    resizePercent,
  } = config;

  return {
    maxSizeKB,
    minQuality,
    formatOpt,
    fixedQuality,
    maxWidth: resizeMode === 'percent' ? null : maxWidth,
    maxHeight: resizeMode === 'percent' ? null : maxHeight,
    preserveAspect,
    compressionLevel,
    lossless,
    resizeMode,
    resizePercent,
  };
}

async function compressImage(file, config) {
  const {
    maxSizeKB = DEFAULT_MAX_SIZE_KB,
    minQuality = DEFAULT_MIN_QUALITY,
    format: formatOpt = 'auto',
    skipExisting = false,
    dryRun = false,
    mode = 'targetSize',
    preserveAspect = true,
    compressionLevel,
    lossless = false,
    naming = {},
    overwrite = false,
    quality: fixedQuality,
    resizeMode,
    resizePercent,
    maxWidth,
    maxHeight,
  } = config;

  const { fullPath, relativePath, name, size: originalSize } = file;
  const maxSizeBytes = maxSizeKB * 1024;
  const ext = path.extname(name).toLowerCase();

  const outputPath = resolveOutputPath(file, config);
  const outputFolder = path.dirname(outputPath);

  ensureDir(outputFolder);

  const reportFormat = formatOpt === 'auto' ? getFormatFromExt(ext) : formatOpt;

  if (skipExisting && fs.existsSync(outputPath)) {
    return {
      status: 'existing',
      originalSize,
      newSize: 0,
      file: name,
      width: 0,
      height: 0,
      outWidth: 0,
      outHeight: 0,
      outputPath,
      format: reportFormat,
    };
  }

  if (mode === 'targetSize' && originalSize <= maxSizeBytes && formatOpt === 'auto' && !lossless) {
    if (!dryRun) {
      if (overwrite) {
        safeRename(fullPath, outputPath);
      } else {
        fs.copyFileSync(fullPath, outputPath);
      }
    }
    const metadata = await sharp(fullPath).metadata();
    return {
      status: 'skipped',
      originalSize,
      newSize: originalSize,
      file: name,
      width: metadata.width,
      height: metadata.height,
      outWidth: metadata.width,
      outHeight: metadata.height,
      outputPath,
      format: getFormatFromExt(ext),
    };
  }

  if (dryRun) {
    return {
      status: 'would-process',
      originalSize,
      newSize: 0,
      file: name,
      width: 0,
      height: 0,
      outWidth: 0,
      outHeight: 0,
      outputPath,
      format: reportFormat,
    };
  }

  const metadata = await sharp(fullPath).metadata();
  const { width: origWidth, height: origHeight } = metadata;
  const outputFormat = getOutputFormat(config, ext);

  let { width: resizeWidth, height: resizeHeight } = calcResizeDimensions(origWidth, origHeight, config);

  if (mode === 'targetSize') {
    const heuristic = calcResizeHeuristic(originalSize, maxSizeBytes, resizeWidth, resizeHeight);
    resizeWidth = heuristic.resizeWidth;
    resizeHeight = heuristic.resizeHeight;
  }

  if (resizeMode !== 'percent') {
    const finalDims = clampDimensions(resizeWidth, resizeHeight, maxWidth, maxHeight);
    resizeWidth = finalDims.width;
    resizeHeight = finalDims.height;
  }

  const writeBuffer = (buf) => {
    if (overwrite) {
      const tmp = outputPath + '.imgcrush_tmp';
      fs.writeFileSync(tmp, buf);
      safeRename(tmp, outputPath);
    } else {
      fs.writeFileSync(outputPath, buf);
    }
  };

  if (mode === 'quality') {
    const fitMethod = preserveAspect ? 'inside' : 'fill';
    const pipeline = sharp(fullPath).resize(resizeWidth, resizeHeight, {
      fit: fitMethod,
      withoutEnlargement: true,
    });

    const buffer = await applyFormat(pipeline, outputFormat, fixedQuality, compressionLevel, lossless).toBuffer();

    if (!dryRun) {
      writeBuffer(buffer);
    }

    const outMeta = await sharp(buffer).metadata();
    return {
      status: 'compressed',
      originalSize,
      newSize: buffer.length,
      file: name,
      quality: lossless ? undefined : fixedQuality,
      dimensions: `${origWidth}x${origHeight} → ${outMeta.width}x${outMeta.height}`,
      width: origWidth,
      height: origHeight,
      outWidth: outMeta.width,
      outHeight: outMeta.height,
      outputPath,
      format: outputFormat,
    };
  }

  const fitMethod = preserveAspect ? 'inside' : 'fill';

  let pipeline = sharp(fullPath).resize(resizeWidth, resizeHeight, {
    fit: fitMethod,
    withoutEnlargement: true,
  });
  let testBuffer = await applyFormat(pipeline, outputFormat, minQuality, compressionLevel, lossless).toBuffer();

  while (testBuffer.length > maxSizeBytes && resizeWidth > 200) {
    resizeWidth = Math.round(resizeWidth * 0.75);
    resizeHeight = Math.round(resizeHeight * 0.75);
    resizeWidth = Math.max(resizeWidth, 200);
    resizeHeight = Math.max(resizeHeight, 200);

    pipeline = sharp(fullPath).resize(resizeWidth, resizeHeight, {
      fit: fitMethod,
      withoutEnlargement: true,
    });
    testBuffer = await applyFormat(pipeline, outputFormat, minQuality, compressionLevel, lossless).toBuffer();
  }

  let bestBuffer = testBuffer;
  let bestQuality = minQuality;

  if (testBuffer.length <= maxSizeBytes) {
    let lo = minQuality;
    let hi = 95;

    while (lo <= hi) {
      const mid = Math.floor((lo + hi) / 2);

      const p = sharp(fullPath).resize(resizeWidth, resizeHeight, {
        fit: fitMethod,
        withoutEnlargement: true,
      });
      const buf = await applyFormat(p, outputFormat, mid, compressionLevel, lossless).toBuffer();

      if (buf.length <= maxSizeBytes) {
        bestBuffer = buf;
        bestQuality = mid;
        lo = mid + 1;
      } else {
        hi = mid - 1;
      }
    }
  }

  if (!dryRun) {
    writeBuffer(bestBuffer);
  }

  const outMeta = await sharp(bestBuffer).metadata();
  return {
    status: 'compressed',
    originalSize,
    newSize: bestBuffer.length,
    file: name,
    quality: lossless ? undefined : bestQuality,
    dimensions: `${origWidth}x${origHeight} → ${outMeta.width}x${outMeta.height}`,
    width: origWidth,
    height: origHeight,
    outWidth: outMeta.width,
    outHeight: outMeta.height,
    outputPath,
    format: outputFormat,
  };
}

async function previewImage(file, config) {
  const {
    mode = 'targetSize',
    quality: fixedQuality = 80,
    lossless = false,
    maxWidth,
    maxHeight,
    resizeMode,
    resizePercent,
  } = config;

  const ext = path.extname(file.name).toLowerCase();
  const metadata = await sharp(file.fullPath).metadata();
  const { width: origWidth, height: origHeight } = metadata;
  const outputFormat = getOutputFormat(config, ext);

  let { width: resizeWidth, height: resizeHeight } = calcResizeDimensions(origWidth, origHeight, config);

  if (mode === 'targetSize') {
    const maxSizeBytes = (config.maxSizeKB || DEFAULT_MAX_SIZE_KB) * 1024;
    const heuristic = calcResizeHeuristic(file.size, maxSizeBytes, resizeWidth, resizeHeight);
    resizeWidth = heuristic.resizeWidth;
    resizeHeight = heuristic.resizeHeight;
  }

  const clamped = clampDimensions(resizeWidth, resizeHeight, maxWidth, maxHeight);
  resizeWidth = clamped.width;
  resizeHeight = clamped.height;

  const fitMethod = config.preserveAspect !== false ? 'inside' : 'fill';
  const pipeline = sharp(file.fullPath).resize(resizeWidth, resizeHeight, {
    fit: fitMethod,
    withoutEnlargement: true,
  });

  const q = mode === 'quality' ? (fixedQuality || 80) : (config.minQuality || DEFAULT_MIN_QUALITY);
  const buffer = await applyFormat(pipeline, outputFormat, lossless ? undefined : q, config.compressionLevel, lossless).toBuffer();

  const outMeta = await sharp(buffer).metadata();
  return {
    originalSize: file.size,
    newSize: buffer.length,
    buffer,
    width: origWidth,
    height: origHeight,
    outWidth: outMeta.width,
    outHeight: outMeta.height,
    format: outputFormat,
  };
}

async function generateThumbnail(file, size = 160) {
  try {
    const buffer = await sharp(file.fullPath)
      .resize(size, size, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 60 })
      .toBuffer();
    return { buffer, width: size, height: size };
  } catch {
    return null;
  }
}

async function readMetadata(file) {
  try {
    const meta = await sharp(file.fullPath).metadata();
    return { width: meta.width, height: meta.height };
  } catch {
    return { width: 0, height: 0 };
  }
}

async function processBatch(files, config, onEvent) {
  const results = [];
  const concurrency = config.concurrency || DEFAULT_CONCURRENCY;

  for (let i = 0; i < files.length; i += concurrency) {
    const batch = files.slice(i, i + concurrency);
    const batchResults = await Promise.all(
      batch.map((file) =>
        compressImage(file, config).catch((err) => ({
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
      results.push(result);
      if (onEvent) onEvent(result);
    }
  }

  return results;
}

module.exports = {
  compressImage,
  previewImage,
  generateThumbnail,
  readMetadata,
  processBatch,
  getOutputFormat,
  calcResizeHeuristic,
  calcResizeDimensions,
  clampDimensions,
  applyFormat,
  resolveOutputPath,
  DEFAULT_MAX_SIZE_KB,
  DEFAULT_MIN_QUALITY,
  DEFAULT_CONCURRENCY,
};
