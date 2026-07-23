const { app, BrowserWindow, ipcMain, dialog, shell, protocol } = require('electron');
const path = require('path');
const { fork } = require('child_process');
const mediaProtocol = require('./protocol');
const historyStore = require('./history');

let mainWindow;
let worker;
let reqCounter = 0;
const pending = new Map();
const workerQueue = [];
let workerBusy = false;

function isDev() {
  if (app.isPackaged) return false;
  try {
    require('fs').accessSync(path.join(__dirname, '..', 'dist', 'index.html'));
    return process.env.NODE_ENV === 'development';
  } catch {
    return true;
  }
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 840,
    minWidth: 960,
    minHeight: 640,
    title: 'imgcrush',
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default',
    backgroundColor: '#0d0d0d',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
    },
  });

  mainWindow.once('ready-to-show', () => mainWindow.show());

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  if (isDev()) {
    mainWindow.loadURL('http://localhost:5173');
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }
}

function spawnWorker() {
  if (worker && worker.connected) return;

  worker = fork(path.join(__dirname, 'worker.js'), [], {
    env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' },
    stdio: ['pipe', 'pipe', 'pipe', 'ipc'],
  });

  worker.on('message', handleWorkerMessage);
  worker.on('exit', (code) => {
    if (code !== 0 && !worker._killed) {
      console.error(`Worker exited with code ${code}`);
    }
    worker = null;
    clearPending(new Error('Worker process died'));
  });

  const thumbDir = mediaProtocol.getThumbDir();
  const previewDir = mediaProtocol.getPreviewDir();

  return sendToWorker({ type: 'init', thumbDir, previewDir });
}

function sendToWorker(msg) {
  const id = ++reqCounter;
  msg.id = id;

  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject, type: msg.type, results: null, accum: [] });

    if (!worker || !worker.connected) {
      workerQueue.push({ msg, id, resolve, reject });
      if (workerQueue.length === 1) {
        spawnWorker().then(() => drainQueue()).catch(err => {
          const handler = pending.get(id);
          if (handler) handler.reject(err);
        });
      }
    } else {
      worker.send(msg);
    }
  });
}

function drainQueue() {
  while (workerQueue.length > 0 && worker && worker.connected) {
    const { msg } = workerQueue.shift();
    worker.send(msg);
  }
}

function clearPending(err) {
  for (const [id, handler] of pending) {
    handler.reject(err);
    pending.delete(id);
  }
}

function handleWorkerMessage(msg) {
  const handler = pending.get(msg.id);
  if (!handler) return;

  switch (msg.type) {
    case 'init:ok':
      handler.resolve();
      pending.delete(msg.id);
      drainQueue();
      break;

    case 'scan:batch':
      handler.accum.push(...msg.items);
      mainWindow?.webContents.send('scan:batch', {
        items: msg.items,
        index: msg.index,
        total: msg.total,
      });
      break;

    case 'scan:done':
      handler.resolve(handler.accum);
      pending.delete(msg.id);
      break;

    case 'process:progress':
      handler.accum.push(msg.result);
      mainWindow?.webContents.send('process:progress', {
        result: msg.result,
        index: msg.index,
        total: msg.total,
      });
      break;

    case 'process:done':
      handler.resolve({ results: handler.accum, cancelled: false });
      pending.delete(msg.id);
      workerBusy = false;
      break;

    case 'process:cancelled':
      handler.resolve({ results: handler.accum, cancelled: true });
      pending.delete(msg.id);
      workerBusy = false;
      break;

    case 'preview:result':
      handler.resolve({
        stats: msg.stats,
        previewUrl: mediaProtocol.previewUrl(msg.previewPath),
      });
      pending.delete(msg.id);
      break;

    case 'thumb:result':
      handler.resolve(msg.thumbPath ? mediaProtocol.thumbUrl(msg.thumbPath) : null);
      pending.delete(msg.id);
      break;

    case 'metadata:batch':
      handler.resolve(msg.items);
      pending.delete(msg.id);
      break;

    case 'error':
      handler.reject(new Error(msg.message));
      pending.delete(msg.id);
      break;

    default:
      break;
  }
}

function registerIpc() {
  ipcMain.handle('dialog:selectFiles', async () => {
    const result = await dialog.showOpenDialog(mainWindow, {
      properties: ['openFile', 'multiSelections'],
      filters: [
        { name: 'Images', extensions: ['jpg', 'jpeg', 'png', 'webp', 'avif', 'tiff', 'tif'] },
        { name: 'All Files', extensions: ['*'] },
      ],
    });
    if (result.canceled) return [];
    result.filePaths.forEach(p => mediaProtocol.addAllowedRoot(path.dirname(p)));
    return result.filePaths;
  });

  ipcMain.handle('dialog:selectFolder', async () => {
    const result = await dialog.showOpenDialog(mainWindow, {
      properties: ['openDirectory'],
    });
    if (result.canceled) return null;
    const dir = result.filePaths[0];
    mediaProtocol.addAllowedRoot(dir);
    return dir;
  });

  ipcMain.handle('dialog:selectOutputDir', async () => {
    const result = await dialog.showOpenDialog(mainWindow, {
      properties: ['openDirectory', 'createDirectory'],
    });
    if (result.canceled) return null;
    const dir = result.filePaths[0];
    mediaProtocol.addAllowedRoot(dir);
    return dir;
  });

  ipcMain.handle('scan:start', async (_, { paths, recursive }) => {
    paths.forEach(p => {
      const stat = require('fs').statSync(p);
      if (stat.isDirectory()) {
        mediaProtocol.addAllowedRoot(p);
      } else {
        mediaProtocol.addAllowedRoot(path.dirname(p));
      }
    });

    const results = await sendToWorker({ type: 'scan', paths, recursive });
    return results;
  });

  ipcMain.handle('process:start', async (_, { files, config }) => {
    if (config.outputDir) {
      mediaProtocol.addAllowedRoot(config.outputDir);
    }

    const { results, cancelled } = await sendToWorker({
      type: 'process',
      files: files.map(f => ({
        fullPath: f.fullPath,
        relativePath: f.relativePath,
        name: f.name,
        size: f.size,
      })),
      config,
    });

    return { results, cancelled };
  });

  ipcMain.on('process:cancel', () => {
    if (worker && worker.connected) {
      worker.send({ type: 'cancel' });
    }
  });

  ipcMain.handle('preview:generate', async (_, { file, config }) => {
    return sendToWorker({ type: 'preview', file, config });
  });

  ipcMain.handle('thumb:generate', async (_, { file, size }) => {
    return sendToWorker({ type: 'thumb', file, size });
  });

  ipcMain.handle('metadata:load', async (_, { items }) => {
    return sendToWorker({ type: 'metadata', items });
  });

  ipcMain.handle('shell:openPath', async (_, p) => {
    return shell.openPath(p);
  });

  ipcMain.handle('shell:showInFolder', async (_, p) => {
    return shell.showItemInFolder(p);
  });

  ipcMain.handle('history:load', () => {
    return historyStore.loadHistory();
  });

  ipcMain.handle('history:add', (_, entry) => {
    return historyStore.addEntry(entry);
  });

  ipcMain.handle('history:clear', () => {
    return historyStore.clearHistory();
  });

  ipcMain.handle('app:getLocale', () => {
    return app.getLocale();
  });
}

app.whenReady().then(async () => {
  mediaProtocol.register();
  registerIpc();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('before-quit', () => {
  if (worker) {
    worker._killed = true;
    worker.kill();
    worker = null;
  }
});
