import { useState, useCallback, useRef, useEffect } from 'react';
import { useI18n } from '../i18n';
import useStore from '../store';
import Button from './ui/Button';

const RECENT_KEY = 'imgcrush-recent-folders';
const MAX_RECENT = 5;

function loadRecent() {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

function saveRecent(folders) {
  try { localStorage.setItem(RECENT_KEY, JSON.stringify(folders)); } catch {}
}

function addRecent(dir) {
  const recent = loadRecent().filter((d) => d !== dir);
  recent.unshift(dir);
  const trimmed = recent.slice(0, MAX_RECENT);
  saveRecent(trimmed);
  return trimmed;
}

export default function DropZone() {
  const { t } = useI18n();
  const addItems = useStore((s) => s.addItems);
  const addToast = useStore((s) => s.addToast);
  const [dragover, setDragover] = useState(false);
  const [recentFolders, setRecentFolders] = useState(loadRecent);
  const counter = useRef(0);

  const handleDragIn = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    counter.current++;
    if (e.dataTransfer?.types?.includes('Files')) {
      setDragover(true);
    }
  }, []);

  const handleDragOut = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    counter.current--;
    if (counter.current <= 0) {
      counter.current = 0;
      setDragover(false);
    }
  }, []);

  const handleDrop = useCallback(async (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragover(false);
    counter.current = 0;

    const files = e.dataTransfer?.files;
    if (!files || files.length === 0) return;

    const paths = [];
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      if (f.path) {
        paths.push(f.path);
      }
    }

    if (paths.length === 0) return;

    addToast({ message: t('toast.scanning'), variant: 'info' });

    try {
      const items = await window.api.scan(paths, false);
      if (items.length === 0) {
        addToast({ message: t('toast.noImages'), variant: 'error' });
        return;
      }
      addItems(items);
      addToast({ message: t('toast.scanned', { count: items.length }), variant: 'success' });

      const dir = paths[0].split('/').slice(0, -1).join('/') || '/';
      setRecentFolders(addRecent(dir));
    } catch (err) {
      addToast({ message: `${t('toast.error')}: ${err.message}`, variant: 'error' });
    }
  }, [addItems, addToast, t]);

  const handleSelectFiles = useCallback(async () => {
    try {
      const paths = await window.api.selectFiles();
      if (!paths || paths.length === 0) return;
      addToast({ message: t('toast.scanning'), variant: 'info' });
      const items = await window.api.scan(paths, false);
      if (items.length === 0) {
        addToast({ message: t('toast.noImages'), variant: 'error' });
        return;
      }
      addItems(items);
      addToast({ message: t('toast.scanned', { count: items.length }), variant: 'success' });

      const dir = paths[0].split('/').slice(0, -1).join('/') || '/';
      setRecentFolders(addRecent(dir));
    } catch (err) {
      addToast({ message: `${t('toast.error')}: ${err.message}`, variant: 'error' });
    }
  }, [addItems, addToast, t]);

  const handleSelectFolder = useCallback(async () => {
    try {
      const dir = await window.api.selectFolder();
      if (!dir) return;
      addToast({ message: t('toast.scanning'), variant: 'info' });
      const items = await window.api.scan([dir], false);
      if (items.length === 0) {
        addToast({ message: t('toast.noImages'), variant: 'error' });
        return;
      }
      addItems(items);
      addToast({ message: t('toast.scanned', { count: items.length }), variant: 'success' });
      setRecentFolders(addRecent(dir));
    } catch (err) {
      addToast({ message: `${t('toast.error')}: ${err.message}`, variant: 'error' });
    }
  }, [addItems, addToast, t]);

  const handleRecentClick = useCallback(async (dir) => {
    addToast({ message: t('toast.scanning'), variant: 'info' });
    try {
      const items = await window.api.scan([dir], false);
      if (items.length === 0) {
        addToast({ message: t('toast.noImages'), variant: 'error' });
        return;
      }
      addItems(items);
      addToast({ message: t('toast.scanned', { count: items.length }), variant: 'success' });
    } catch (err) {
      addToast({ message: `${t('toast.error')}: ${err.message}`, variant: 'error' });
    }
  }, [addItems, addToast, t]);

  useEffect(() => {
    const el = document.body;
    el.addEventListener('dragenter', handleDragIn);
    el.addEventListener('dragover', handleDragIn);
    el.addEventListener('dragleave', handleDragOut);
    el.addEventListener('drop', handleDrop);
    return () => {
      el.removeEventListener('dragenter', handleDragIn);
      el.removeEventListener('dragover', handleDragIn);
      el.removeEventListener('dragleave', handleDragOut);
      el.removeEventListener('drop', handleDrop);
    };
  }, [handleDragIn, handleDragOut, handleDrop]);

  return (
    <div style={{
      flex: 1,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 'var(--spacing-3xl)',
    }}>
      <div style={{
        width: '100%',
        maxWidth: '560px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 'var(--spacing-xl)',
      }}>
        <div style={{
          width: '100%',
          border: `2px dashed ${dragover ? 'var(--accent)' : 'var(--border)'}`,
          borderRadius: 'var(--radius-xl)',
          padding: 'var(--spacing-3xl)',
          background: dragover ? 'var(--accent-muted)' : 'var(--bg-surface)',
          transition: 'all var(--transition-base)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 'var(--spacing-lg)',
          cursor: 'default',
        }}>
          <div style={{
            fontSize: '48px',
            opacity: dragover ? 1 : 0.3,
            transition: 'opacity var(--transition-base)',
          }}>
            📁
          </div>
          <div style={{
            fontSize: 'var(--font-size-xl)',
            fontWeight: 600,
            color: 'var(--text-primary)',
            textAlign: 'center',
          }}>
            {t('drop.title')}
          </div>
          <div style={{
            fontSize: 'var(--font-size-md)',
            color: 'var(--text-tertiary)',
          }}>
            {t('drop.subtitle')}
          </div>
          <div style={{
            fontSize: 'var(--font-size-xs)',
            color: 'var(--text-tertiary)',
            opacity: 0.6,
          }}>
            {t('drop.formats')}
          </div>
        </div>

        <div style={{
          display: 'flex',
          gap: 'var(--spacing-sm)',
        }}>
          <Button variant="secondary" size="lg" onClick={handleSelectFiles}>
            🖼 {t('drop.btn.files')}
          </Button>
          <Button size="lg" onClick={handleSelectFolder}>
            📂 {t('drop.btn.folder')}
          </Button>
        </div>

        {recentFolders.length > 0 && (
          <div style={{
            width: '100%',
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--spacing-sm)',
          }}>
            <div style={{
              fontSize: 'var(--font-size-xs)',
              color: 'var(--text-tertiary)',
              fontWeight: 500,
              paddingLeft: '4px',
            }}>
              {t('drop.recent')}
            </div>
            {recentFolders.map((dir) => (
              <button
                key={dir}
                onClick={() => handleRecentClick(dir)}
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--bg-surface)',
                  color: 'var(--text-secondary)',
                  cursor: 'pointer',
                  textAlign: 'left',
                  fontSize: 'var(--font-size-sm)',
                  transition: 'all var(--transition-fast)',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = 'var(--accent)';
                  e.currentTarget.style.color = 'var(--text-primary)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = 'var(--border)';
                  e.currentTarget.style.color = 'var(--text-secondary)';
                }}
              >
                📂 {dir}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
