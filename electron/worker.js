const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const engine = require('../engine');

let thumbDir;
let previewDir;
let cancelled = false;

function hashPath(filePath) {
  return crypto.createHash('md5').update(filePath).digest('hex').slice(0, 12);
}

process.on('message', async (msg) => {
  try {
    switch (msg.type) {
      case 'init': {
        thumbDir = msg.thumbDir;
        previewDir = msg.previewDir;
        fs.mkdirSync(thumbDir, { recursive: true });
        fs.mkdirSync(previewDir, { recursive: true });
        process.send({ id: msg.id, type: 'init:ok' });
        break;
      }

      case 'scan': {
        const files = await engine.scanImages(msg.paths, {
          recursive: msg.recursive,
        });

        const BATCH_SIZE = 50;
        for (let i = 0; i < files.length; i += BATCH_SIZE) {
          const batch = files.slice(i, i + BATCH_SIZE);
          process.send({
            id: msg.id,
            type: 'scan:batch',
            items: batch,
            index: i,
            total: files.length,
          });
        }

        process.send({
          id: msg.id,
          type: 'scan:done',
          total: files.length,
        });
        break;
      }

      case 'metadata': {
        const batch = [];
        for (const item of msg.items) {
          const meta = await engine.readMetadata(item);
          batch.push({
            path: item.fullPath,
            width: meta.width,
            height: meta.height,
          });
        }
        process.send({
          id: msg.id,
          type: 'metadata:batch',
          items: batch,
        });
        break;
      }

      case 'process': {
        cancelled = false;
        const results = [];
        let doneIndex = 0;
        const total = msg.files.length;

        await engine.processBatch(msg.files, msg.config, (result) => {
          if (cancelled) return;

          doneIndex++;
          process.send({
            id: msg.id,
            type: 'process:progress',
            result,
            index: doneIndex,
            total,
          });

          results.push(result);
        });

        process.send({
          id: msg.id,
          type: cancelled ? 'process:cancelled' : 'process:done',
          results: results.filter(r => !r._interrupted),
          cancelled,
        });
        break;
      }

      case 'preview': {
        const result = await engine.previewImage(msg.file, msg.config);
        const hash = hashPath(msg.file.fullPath);
        const ext = engine.EXTENSION_MAP[result.format] || '.jpg';
        // Unique name per preview so the renderer's <img> actually reloads;
        // a stable URL would keep serving the stale cached image.
        const outName = `preview-${hash}-${Date.now()}${ext}`;
        const outPath = path.join(previewDir, outName);

        // Drop stale previews of the same source file.
        for (const f of fs.readdirSync(previewDir)) {
          if (f.startsWith(`preview-${hash}`) && f !== outName) {
            try { fs.unlinkSync(path.join(previewDir, f)); } catch {}
          }
        }

        fs.writeFileSync(outPath, result.buffer);

        process.send({
          id: msg.id,
          type: 'preview:result',
          stats: {
            originalSize: result.originalSize,
            newSize: result.newSize,
            width: result.width,
            height: result.height,
            outWidth: result.outWidth,
            outHeight: result.outHeight,
            format: result.format,
          },
          previewPath: outName,
        });
        break;
      }

      case 'thumb': {
        const thumb = await engine.generateThumbnail(msg.file, msg.size || 160);
        if (!thumb) {
          process.send({ id: msg.id, type: 'thumb:result', thumbPath: null });
          break;
        }

        const hash = hashPath(msg.file.fullPath);
        const outName = `thumb-${hash}-${msg.size || 160}.webp`;
        const outPath = path.join(thumbDir, outName);

        fs.writeFileSync(outPath, thumb.buffer);

        process.send({
          id: msg.id,
          type: 'thumb:result',
          thumbPath: outName,
        });
        break;
      }

      case 'cancel':
        cancelled = true;
        break;

      default:
        process.send({ id: msg.id, type: 'error', message: `Unknown message type: ${msg.type}` });
    }
  } catch (err) {
    process.send({ id: msg.id, type: 'error', message: err.message });
  }
});
