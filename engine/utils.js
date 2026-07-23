const path = require('path');
const { getExt, EXTENSION_MAP } = require('./formats');

function formatSize(bytes) {
  if (typeof bytes !== 'number' || bytes < 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function getOutputFileName(relativePath, format, naming = {}) {
  const parsed = path.parse(relativePath);
  const dirWithSep = parsed.dir ? parsed.dir + path.sep : '';

  let name = parsed.name;
  if (naming.prefix) name = naming.prefix + name;
  if (naming.suffix) name = name + naming.suffix;

  let ext;
  if (format === 'auto') {
    ext = parsed.ext;
  } else {
    ext = EXTENSION_MAP[format] || '.' + format;
  }

  return dirWithSep + name + ext;
}

function getOutputPathFromSource(fullPath, format, naming = {}) {
  const dir = path.dirname(fullPath);
  const name = path.basename(fullPath);
  const outName = getOutputFileName(name, format, naming);
  return path.join(dir, outName);
}

function getOutputPath(inputPath, outputDir, format) {
  const relativePath = path.relative(path.dirname(inputPath), inputPath);
  const outName = getOutputFileName(path.basename(inputPath), format);
  return path.join(outputDir, outName);
}

function calcReduction(originalSize, newSize) {
  if (!originalSize || originalSize <= 0) return 0;
  return ((1 - newSize / originalSize) * 100).toFixed(1);
}

function ensureDir(dir) {
  const fs = require('fs');
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function safeRename(src, dst) {
  const fs = require('fs');
  try { fs.unlinkSync(dst); } catch (_) {}
  fs.renameSync(src, dst);
}

module.exports = {
  formatSize,
  getOutputFileName,
  getOutputPathFromSource,
  getOutputPath,
  calcReduction,
  ensureDir,
  safeRename,
};
