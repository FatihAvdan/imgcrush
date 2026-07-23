const PRESETS = {
  'max-quality': {
    id: 'max-quality',
    label: 'Maximum Quality',
    labelTr: 'Maksimum Kalite',
    icon: '✦',
    description: 'Lossless or near-lossless results',
    descriptionTr: 'Kayıpsız veya kayıpsıza yakın sonuç',
    config: {
      mode: 'quality',
      quality: 95,
      format: 'auto',
      maxWidth: null,
      maxHeight: null,
      maxSizeKB: null,
      preserveAspect: true,
      compressionLevel: null,
    },
  },
  balanced: {
    id: 'balanced',
    label: 'Balanced',
    labelTr: 'Dengeli',
    icon: '⚖',
    description: 'Great quality with sensible file size',
    descriptionTr: 'İyi kalite, makul dosya boyutu',
    config: {
      mode: 'quality',
      quality: 82,
      format: 'auto',
      maxWidth: 2560,
      maxHeight: 2560,
      maxSizeKB: null,
      preserveAspect: true,
      compressionLevel: null,
    },
  },
  'small-file': {
    id: 'small-file',
    label: 'Small File Size',
    labelTr: 'Küçük Dosya Boyutu',
    icon: '⚡',
    description: 'Optimized for minimal file size (100KB target)',
    descriptionTr: 'Minimum dosya boyutu için optimize (100KB hedef)',
    config: {
      mode: 'targetSize',
      maxSizeKB: 100,
      minQuality: 10,
      format: 'auto',
      maxWidth: null,
      maxHeight: null,
      preserveAspect: true,
      compressionLevel: null,
    },
  },
  'web-optimized': {
    id: 'web-optimized',
    label: 'Web Optimized',
    labelTr: 'Web Optimize',
    icon: '🌐',
    description: 'WebP format, max 1920px, 80% quality',
    descriptionTr: 'WebP formatı, maks 1920px, %80 kalite',
    config: {
      mode: 'quality',
      quality: 80,
      format: 'webp',
      maxWidth: 1920,
      maxHeight: 1920,
      maxSizeKB: null,
      preserveAspect: true,
      compressionLevel: null,
    },
  },
  custom: {
    id: 'custom',
    label: 'Custom',
    labelTr: 'Özel',
    icon: '⚙',
    description: 'Your own settings',
    descriptionTr: 'Kendi ayarların',
    config: {},
  },
};

function getPreset(id) {
  return PRESETS[id] || PRESETS.custom;
}

function getPresetConfig(id) {
  const preset = PRESETS[id];
  if (!preset || id === 'custom') return {};
  return { ...preset.config };
}

module.exports = { PRESETS, getPreset, getPresetConfig };
