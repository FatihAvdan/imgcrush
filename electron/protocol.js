const { protocol, net } = require('electron');
const fs = require('fs');
const path = require('path');
const { app } = require('electron');

const allowedRoots = new Set();

let thumbDir;
let previewDir;

function setAllowedRoots(roots) {
  allowedRoots.clear();
  for (const r of roots) {
    if (r) allowedRoots.add(path.resolve(r));
  }
}

function addAllowedRoot(root) {
  if (root) allowedRoots.add(path.resolve(root));
}

function isAllowed(filePath) {
  if (!filePath) return false;
  const resolved = path.resolve(filePath);
  for (const root of allowedRoots) {
    if (resolved === root || resolved.startsWith(root + path.sep)) {
      return true;
    }
  }
  return false;
}

function getThumbDir() {
  if (!thumbDir) {
    thumbDir = path.join(app.getPath('userData'), 'thumbnails');
    fs.mkdirSync(thumbDir, { recursive: true });
    addAllowedRoot(thumbDir);
  }
  return thumbDir;
}

function getPreviewDir() {
  if (!previewDir) {
    previewDir = path.join(app.getPath('userData'), 'previews');
    fs.mkdirSync(previewDir, { recursive: true });
    addAllowedRoot(previewDir);
  }
  return previewDir;
}

const MIME_MAP = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.tiff': 'image/tiff',
  '.tif': 'image/tiff',
};

function register() {
  protocol.handle('media', async (request) => {
    const url = new URL(request.url);

    let filePath;

    if (url.host === 'thumb') {
      const name = url.pathname.replace(/^\//, '');
      filePath = path.join(getThumbDir(), name);
    } else if (url.host === 'preview') {
      const name = url.pathname.replace(/^\//, '');
      filePath = path.join(getPreviewDir(), name);
    } else if (url.host === 'file') {
      filePath = decodeURIComponent(url.pathname.slice(1));
    } else {
      return new Response('Not Found', { status: 404 });
    }

    if (!isAllowed(filePath)) {
      return new Response('Forbidden', { status: 403 });
    }

    try {
      const data = await fs.promises.readFile(filePath);
      const ext = path.extname(filePath).toLowerCase();
      const contentType = MIME_MAP[ext] || 'application/octet-stream';
      return new Response(data, {
        headers: {
          'content-type': contentType,
          'cache-control': 'public, max-age=3600',
        },
      });
    } catch (err) {
      return new Response('Not Found', { status: 404 });
    }
  });
}

function mediaUrl(filePath) {
  return `media://file/${encodeURIComponent(path.resolve(filePath))}`;
}

function thumbUrl(hash) {
  return `media://thumb/${hash}`;
}

function previewUrl(hash) {
  return `media://preview/${hash}`;
}

module.exports = {
  register,
  setAllowedRoots,
  addAllowedRoot,
  getThumbDir,
  getPreviewDir,
  mediaUrl,
  thumbUrl,
  previewUrl,
};
