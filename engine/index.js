const { SUPPORTED_EXTENSIONS, FORMAT_MAP, FORMAT_LABELS, OUTPUT_FORMATS, EXTENSION_MAP, getFormatFromExt } = require('./formats');
const { formatSize, getOutputFileName, getOutputPathFromSource, getOutputPath, calcReduction, ensureDir, safeRename } = require('./utils');
const { collectFiles, scanImages } = require('./scan');
const {
  compressImage,
  previewImage,
  generateThumbnail,
  readMetadata,
  processBatch,
  calcResizeDimensions,
  DEFAULT_MAX_SIZE_KB,
  DEFAULT_MIN_QUALITY,
  DEFAULT_CONCURRENCY,
} = require('./compress');
const { PRESETS, getPreset, getPresetConfig } = require('./presets');

module.exports = {
  SUPPORTED_EXTENSIONS,
  FORMAT_MAP,
  FORMAT_LABELS,
  OUTPUT_FORMATS,
  EXTENSION_MAP,
  getFormatFromExt,
  formatSize,
  getOutputFileName,
  getOutputPathFromSource,
  getOutputPath,
  calcReduction,
  ensureDir,
  safeRename,
  collectFiles,
  scanImages,
  compressImage,
  previewImage,
  generateThumbnail,
  readMetadata,
  processBatch,
  calcResizeDimensions,
  PRESETS,
  getPreset,
  getPresetConfig,
  DEFAULT_MAX_SIZE_KB,
  DEFAULT_MIN_QUALITY,
  DEFAULT_CONCURRENCY,
};
