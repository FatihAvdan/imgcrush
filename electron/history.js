const fs = require('fs');
const path = require('path');
const { app } = require('electron');

const MAX_ENTRIES = 100;

function getHistoryPath() {
  return path.join(app.getPath('userData'), 'history.json');
}

function loadHistory() {
  try {
    const p = getHistoryPath();
    if (!fs.existsSync(p)) return [];
    const raw = fs.readFileSync(p, 'utf-8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, MAX_ENTRIES) : [];
  } catch {
    return [];
  }
}

function saveHistory(history) {
  try {
    const limited = history.slice(0, MAX_ENTRIES);
    fs.writeFileSync(getHistoryPath(), JSON.stringify(limited, null, 2), 'utf-8');
  } catch (_) {}
}

function addEntry(entry) {
  const current = loadHistory();
  const updated = [entry, ...current].slice(0, MAX_ENTRIES);
  saveHistory(updated);
  return updated;
}

function clearHistory() {
  try { fs.unlinkSync(getHistoryPath()); } catch (_) {}
  return [];
}

module.exports = { loadHistory, saveHistory, addEntry, clearHistory };
