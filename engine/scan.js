const fs = require('fs');
const path = require('path');
const { SUPPORTED_EXTENSIONS } = require('./formats');

async function collectFiles(dir, recursive, basePath = dir) {
  const results = [];

  let entries;
  try {
    entries = await fs.promises.readdir(dir, { withFileTypes: true });
  } catch {
    return results;
  }

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    const relativePath = path.relative(basePath, fullPath);

    if (entry.isDirectory() && recursive) {
      const subFiles = await collectFiles(fullPath, recursive, basePath);
      results.push(...subFiles);
    } else if (entry.isFile()) {
      const ext = path.extname(entry.name).toLowerCase();
      if (SUPPORTED_EXTENSIONS.has(ext)) {
        let stat;
        try {
          stat = await fs.promises.stat(fullPath);
        } catch {
          continue;
        }
        results.push({
          fullPath,
          relativePath,
          name: entry.name,
          size: stat.size,
        });
      }
    }
  }

  return results;
}

async function scanImages(paths, { recursive = false, concurrency = 8 } = {}) {
  const allFiles = [];

  for (const p of paths) {
    let stat;
    try {
      stat = await fs.promises.stat(p);
    } catch {
      continue;
    }

    if (stat.isDirectory()) {
      if (recursive) {
        const files = await collectFiles(p, true, p);
        allFiles.push(...files);
      } else {
        const entries = await fs.promises.readdir(p, { withFileTypes: true });
        for (const entry of entries) {
          if (!entry.isFile()) continue;
          const ext = path.extname(entry.name).toLowerCase();
          if (!SUPPORTED_EXTENSIONS.has(ext)) continue;
          const fullPath = path.join(p, entry.name);
          const relativePath = path.relative(p, fullPath);
          let fileStat;
          try {
            fileStat = await fs.promises.stat(fullPath);
          } catch {
            continue;
          }
          allFiles.push({
            fullPath,
            relativePath,
            name: entry.name,
            size: fileStat.size,
          });
        }
      }
    } else {
      const ext = path.extname(p).toLowerCase();
      if (SUPPORTED_EXTENSIONS.has(ext)) {
        allFiles.push({
          fullPath: p,
          relativePath: path.basename(p),
          name: path.basename(p),
          size: stat.size,
        });
      }
    }
  }

  return allFiles;
}

module.exports = { collectFiles, scanImages };
