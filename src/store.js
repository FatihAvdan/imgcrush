import { create } from 'zustand';
import { persist } from 'zustand/middleware';

const DEFAULT_SETTINGS = {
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
};

const useStore = create(
  persist(
    (set, get) => ({
      view: 'batch',
      screen: 'queue',
      items: [],
      settings: { ...DEFAULT_SETTINGS },
      outputDir: null,
      processing: false,
      cancelling: false,
      progress: { done: 0, total: 0, currentFile: '', originalSum: 0, outputSum: 0 },
      compareItemId: null,
      toasts: [],
      selectedIds: [],
      theme: 'dark',
      savedPresets: [],
      itemFilter: 'all',
      itemSort: 'name',

      single: {
        item: null,
        status: 'empty',
        result: null,
      },

      setView: (view) => set({ view }),
      setScreen: (screen) => set({ screen }),
      setTheme: (theme) => {
        set({ theme });
        document.documentElement.dataset.theme = theme;
      },
      setItemFilter: (itemFilter) => set({ itemFilter }),
      setItemSort: (itemSort) => set({ itemSort }),

      openCompare: (id) => set({ compareItemId: id }),
      closeCompare: () => set({ compareItemId: null }),

      setSingleItem: (item) =>
        set({ single: { item, status: 'ready', result: null } }),
      startSingleProcess: () =>
        set((s) => ({ single: { ...s.single, status: 'processing' } })),
      finishSingleProcess: (result) =>
        set((s) => ({
          single: { ...s.single, status: result.status === 'error' ? 'error' : 'done', result },
        })),
      resetSingle: () =>
        set({ single: { item: null, status: 'empty', result: null } }),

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
          return { items, screen: items.length === 0 ? 'queue' : s.screen };
        }),

      clearItems: () => set({ items: [], screen: 'queue' }),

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

      savePreset: (name) =>
        set((s) => {
          const existing = s.savedPresets.findIndex((p) => p.name === name);
          const preset = { name, config: { ...s.settings, presetId: 'custom' } };
          const savedPresets = existing >= 0
            ? [...s.savedPresets.slice(0, existing), preset, ...s.savedPresets.slice(existing + 1)]
            : [...s.savedPresets, preset];
          return { savedPresets };
        }),

      loadPreset: (name) =>
        set((s) => {
          const preset = s.savedPresets.find((p) => p.name === name);
          if (!preset) return {};
          return { settings: { ...preset.config, presetId: name } };
        }),

      deletePreset: (name) =>
        set((s) => ({
          savedPresets: s.savedPresets.filter((p) => p.name !== name),
        })),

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

      toggleSelect: (id) =>
        set((s) => {
          const next = s.selectedIds.includes(id)
            ? s.selectedIds.filter((i) => i !== id)
            : [...s.selectedIds, id];
          return { selectedIds: next };
        }),

      selectRange: (ids) =>
        set({ selectedIds: [...new Set(ids)] }),

      selectAll: () =>
        set((s) => ({
          selectedIds: s.items.map((i) => i.id),
        })),

      deselectAll: () => set({ selectedIds: [] }),

      removeSelected: () =>
        set((s) => ({
          items: s.items.filter((i) => !s.selectedIds.includes(i.id)),
          selectedIds: [],
          screen: s.items.filter((i) => !s.selectedIds.includes(i.id)).length === 0 ? 'queue' : s.screen,
        })),
    }),
    {
      name: 'imgcrush-store',
      partialize: (state) => ({
        theme: state.theme,
        settings: state.settings,
        savedPresets: state.savedPresets,
      }),
    }
  )
);

export default useStore;
