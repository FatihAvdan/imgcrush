const SUPPORTED_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif', '.tiff', '.tif']);

const FORMAT_MAP = {
  '.jpg': 'jpg',
  '.jpeg': 'jpg',
  '.png': 'png',
  '.webp': 'webp',
  '.avif': 'avif',
  '.tiff': 'tiff',
  '.tif': 'tiff',
};

const FORMAT_LABELS = {
  auto: 'Auto (original)',
  jpg: 'JPEG',
  png: 'PNG',
  webp: 'WebP',
  avif: 'AVIF',
};

const OUTPUT_FORMATS = ['jpg', 'png', 'webp', 'avif'];

const EXTENSION_MAP = {
  jpg: '.jpg',
  jpeg: '.jpg',
  png: '.png',
  webp: '.webp',
  avif: '.avif',
};

function getExt(name) {
  return name.toLowerCase().endsWith('.jpeg') ? '.jpeg' : name.substring(name.lastIndexOf('.'));
}

function getFormatFromExt(name) {
  const ext = getExt(name).toLowerCase();
  return FORMAT_MAP[ext] || 'jpg';
}

function changeExt(fileName, newFormat) {
  const ext = fileName.lastIndexOf('.');
  const baseName = ext > 0 ? fileName.slice(0, ext) : fileName;
  return baseName + EXTENSION_MAP[newFormat] || baseName + '.' + newFormat;
}

module.exports = {
  SUPPORTED_EXTENSIONS,
  FORMAT_MAP,
  FORMAT_LABELS,
  OUTPUT_FORMATS,
  EXTENSION_MAP,
  getExt,
  getFormatFromExt,
  changeExt,
};
