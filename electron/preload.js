const { contextBridge, ipcRenderer } = require('electron');

const listeners = new Map();

contextBridge.exposeInMainWorld('api', {
  selectFiles: () => ipcRenderer.invoke('dialog:selectFiles'),
  selectFolder: () => ipcRenderer.invoke('dialog:selectFolder'),
  selectOutputDir: () => ipcRenderer.invoke('dialog:selectOutputDir'),

  scan: (paths, recursive) => ipcRenderer.invoke('scan:start', { paths, recursive }),

  process: (files, config) => ipcRenderer.invoke('process:start', { files, config }),
  cancelProcess: () => ipcRenderer.send('process:cancel'),
  retryFailed: (failedItems, config) => ipcRenderer.invoke('process:start', { files: failedItems, config }),

  preview: (file, config) => ipcRenderer.invoke('preview:generate', { file, config }),
  generateThumb: (file, size) => ipcRenderer.invoke('thumb:generate', { file, size }),
  loadMetadata: (items) => ipcRenderer.invoke('metadata:load', { items }),

  openPath: (p) => ipcRenderer.invoke('shell:openPath', p),
  showInFolder: (p) => ipcRenderer.invoke('shell:showInFolder', p),
  getLocale: () => ipcRenderer.invoke('app:getLocale'),

  loadHistory: () => ipcRenderer.invoke('history:load'),
  addHistory: (entry) => ipcRenderer.invoke('history:add', entry),
  clearHistory: () => ipcRenderer.invoke('history:clear'),

  on: (channel, fn) => {
    const key = `${channel}:${listeners.size}`;
    listeners.set(key, { channel, fn });
    ipcRenderer.on(channel, (_, ...args) => fn(...args));
    return () => {
      listeners.delete(key);
      ipcRenderer.removeListener(channel, fn);
    };
  },

  onProgress: (fn) => {
    const unsub = ipcRenderer.on('process:progress', (_, data) => fn(data));
    return () => ipcRenderer.removeListener('process:progress', fn);
  },

  onScanBatch: (fn) => {
    const unsub = ipcRenderer.on('scan:batch', (_, data) => fn(data));
    return () => ipcRenderer.removeListener('scan:batch', fn);
  },
});
