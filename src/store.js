import { create } from 'zustand';

const useStore = create((set, get) => ({
  view: 'batch',
  screen: 'dashboard',
  items: [],
  settings: {
    presetId: 'balanced',
    maxWidth: null,
    maxHeight: null,
    preserveAspect: true,
    format: 'auto',
    quality: 80,
    maxSizeKB: null,
    minQuality: 10,
    compressionLevel: null,
    recursive: false,
    resizeMode: 'original',
    resizePercent: 50,
    lossless: false,
    namingSuffix: '-min',
    namingPrefix: '',
    overwrite: false,
  },
  outputDir: null,
  processing: false,
  cancelling: false,
  progress: { done: 0, total: 0, currentFile: '', originalSum: 0, outputSum: 0 },
  compareItemId: null,
  toasts: [],
  history: [],

  single: {
    item: null,
    status: 'empty',
    result: null,
  },

  setView: (view) => set({ view }),

  setScreen: (screen) => set({ screen }),

  openCompare: (id) => set({ compareItemId: id }),
  closeCompare: () => set({ compareItemId: null }),

  setSingleItem: (item) =>
    set({
      single: { item, status: 'ready', result: null },
    }),
  startSingleProcess: () =>
    set((s) => ({
      single: { ...s.single, status: 'processing' },
    })),
  finishSingleProcess: (result) =>
    set((s) => ({
      single: { ...s.single, status: result.status === 'error' ? 'error' : 'done', result },
    })),
  resetSingle: () =>
    set({
      single: { item: null, status: 'empty', result: null },
    }),

  addItems: (newItems) => {
    const existing = get().items;
    const existingPaths = new Set(existing.map((i) => i.fullPath));
    const unique = newItems.filter((i) => !existingPaths.has(i.fullPath));
    if (unique.length === 0) return;
    set((s) => ({
      items: [
        ...s.items,
        ...unique.map((item) => ({
          ...item,
          id: item.fullPath,
          status: 'ready',
          thumb: null,
          metadata: null,
          result: null,
          error: null,
        })),
      ],
      screen: 'queue',
    }));
  },

  removeItem: (id) =>
    set((s) => {
      const items = s.items.filter((i) => i.id !== id);
      return { items, screen: items.length === 0 ? 'dashboard' : s.screen };
    }),

  clearItems: () => set({ items: [], screen: 'dashboard' }),

  setItemThumb: (id, thumb) =>
    set((s) => ({
      items: s.items.map((i) => (i.id === id ? { ...i, thumb } : i)),
    })),

  setItemMetadata: (id, metadata) =>
    set((s) => ({
      items: s.items.map((i) => (i.id === id ? { ...i, metadata } : i)),
    })),

  setPreset: (presetConfig) =>
    set((s) => ({
      settings: { ...s.settings, ...presetConfig, presetId: presetConfig.presetId || s.settings.presetId },
    })),

  setSetting: (key, value) =>
    set((s) => ({
      settings: { ...s.settings, [key]: value, presetId: 'custom' },
    })),

  setOutputDir: (dir) => set({ outputDir: dir }),

  startProcessing: (total) =>
    set({
      processing: true,
      cancelling: false,
      progress: { done: 0, total, currentFile: '', originalSum: 0, outputSum: 0 },
      screen: 'processing',
    }),

  updateProgress: (result, index, total) =>
    set((s) => {
      const items = s.items.map((i) => {
        if (i.id === result.fullPath || i.name === result.file) {
          if (result.status === 'error') {
            return { ...i, status: 'error', error: result.error };
          }
          return {
            ...i,
            status: result.status === 'compressed' ? 'done' : result.status === 'skipped' ? 'skipped' : 'done',
            result: {
              newSize: result.newSize,
              quality: result.quality,
              outWidth: result.outWidth,
              outHeight: result.outHeight,
              dimensions: result.dimensions,
              format: result.format,
              outputPath: result.outputPath,
            },
          };
        }
        return i;
      });

      const originalSum = s.progress.originalSum + (result.originalSize || 0);
      const outputSum = s.progress.outputSum + (result.newSize || 0);

      return {
        items,
        progress: {
          ...s.progress,
          done: index,
          total,
          currentFile: result.file || result.name,
          originalSum,
          outputSum,
        },
      };
    }),

  finishProcessing: (cancelled) =>
    set((s) => ({
      processing: false,
      cancelling: false,
      screen: cancelled ? 'queue' : 'results',
    })),

  cancelProcessing: () => set({ cancelling: true }),

  resetForRetry: () =>
    set((s) => ({
      items: s.items.map((i) =>
        i.status === 'error' ? { ...i, status: 'ready', result: null, error: null } : i
      ),
      screen: 'queue',
    })),

  addToast: (toast) =>
    set((s) => ({
      toasts: [...s.toasts, { ...toast, id: Date.now() + Math.random() }],
    })),
  removeToast: (id) =>
    set((s) => ({
      toasts: s.toasts.filter((t) => t.id !== id),
    })),

  setHistory: (history) => set({ history }),
  addHistoryEntry: (entry) => {
    set((s) => ({ history: [entry, ...s.history].slice(0, 100) }));
    if (window.api && window.api.addHistory) {
      window.api.addHistory(entry);
    }
  },
  clearHistory: () => {
    set({ history: [] });
    if (window.api && window.api.clearHistory) {
      window.api.clearHistory();
    }
  },
}));

export default useStore;
