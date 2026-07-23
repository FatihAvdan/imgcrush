import { useCallback, useRef } from 'react';
import { useI18n } from '../i18n';
import useStore from '../store';
import QueueItem from './QueueItem';
import SettingsPanel from './SettingsPanel';
import Button from './ui/Button';
import EmptyState from './ui/EmptyState';

export default function Queue() {
  const { t } = useI18n();
  const items = useStore((s) => s.items);
  const outputDir = useStore((s) => s.outputDir);
  const setOutputDir = useStore((s) => s.setOutputDir);
  const addItems = useStore((s) => s.addItems);
  const addToast = useStore((s) => s.addToast);
  const settings = useStore((s) => s.settings);
  const startProcessing = useStore((s) => s.startProcessing);
  const updateProgress = useStore((s) => s.updateProgress);
  const finishProcessing = useStore((s) => s.finishProcessing);
  const unsubRef = useRef(null);
  const cancelProcessing = useStore((s) => s.cancelProcessing);
  const addHistoryEntry = useStore((s) => s.addHistoryEntry);

  const handleAddFiles = async () => {
    try {
      const paths = await window.api.selectFiles();
      if (!paths || paths.length === 0) return;
      const newItems = await window.api.scan(paths, false);
      addItems(newItems);
      if (newItems.length > 0) {
        addToast({ message: t('toast.scanned', { count: newItems.length }), variant: 'success' });
      }
    } catch (err) {
      addToast({ message: `${t('toast.error')}: ${err.message}`, variant: 'error' });
    }
  };

  const handleAddFolder = async () => {
    try {
      const dir = await window.api.selectFolder();
      if (!dir) return;
      const newItems = await window.api.scan([dir], settings.recursive);
      addItems(newItems);
      if (newItems.length > 0) {
        addToast({ message: t('toast.scanned', { count: newItems.length }), variant: 'success' });
      }
    } catch (err) {
      addToast({ message: `${t('toast.error')}: ${err.message}`, variant: 'error' });
    }
  };

  const handleSelectOutput = async () => {
    const dir = await window.api.selectOutputDir();
    if (dir) setOutputDir(dir);
  };

  const handleOptimize = useCallback(async () => {
    if (!outputDir) {
      addToast({ message: t('toast.noOutput'), variant: 'error' });
      return;
    }

    const toProcess = items.filter((i) => i.status === 'ready' || i.status === 'error');
    if (toProcess.length === 0) {
      addToast({ message: 'All images already processed', variant: 'info' });
      return;
    }

    const naming = settings.overwrite
      ? { prefix: '', suffix: '', overwrite: true }
      : { prefix: settings.namingPrefix || '', suffix: settings.namingSuffix || '-min', overwrite: false };

    const config = {
      ...settings,
      outputDir,
      naming,
      overwrite: settings.overwrite,
      mode: settings.maxSizeKB ? 'targetSize' : 'quality',
    };

    startProcessing(toProcess.length);
    addToast({ message: t('toast.procStarted'), variant: 'success' });

    try {
      if (unsubRef.current) {
        unsubRef.current();
        unsubRef.current = null;
      }
      unsubRef.current = window.api.onProgress(({ result, index, total }) => {
        updateProgress(result, index, total);
      });

      const { results, cancelled } = await window.api.process(
        toProcess.map((i) => ({ fullPath: i.fullPath, relativePath: i.relativePath, name: i.name, size: i.size })),
        config
      );

      if (unsubRef.current) {
        unsubRef.current();
        unsubRef.current = null;
      }

      finishProcessing(cancelled);

      if (!cancelled) {
        const done = results.filter((r) => r.status === 'compressed' || r.status === 'skipped').length;
        const fail = results.filter((r) => r.status === 'error').length;
        const origSum = results.reduce((s, r) => s + (r.originalSize || 0), 0);
        const outSum = results.reduce((s, r) => s + (r.newSize || 0), 0);

        addHistoryEntry({
          id: Date.now().toString(),
          date: new Date().toISOString(),
          type: 'batch',
          fileCount: results.length,
          successCount: done,
          failCount: fail,
          originalBytes: origSum,
          outputBytes: outSum,
          outputDir: config.outputDir,
          settingsSummary: {
            presetId: settings.presetId,
            format: settings.format,
            quality: settings.quality,
            maxSizeKB: settings.maxSizeKB,
            resizeMode: settings.resizeMode,
            resizePercent: settings.resizePercent,
            lossless: settings.lossless,
          },
        });

        addToast({ message: t('progress.complete'), variant: 'success' });
      } else {
        addToast({ message: t('toast.cancelled'), variant: 'info' });
      }
    } catch (err) {
      addToast({ message: `${t('toast.error')}: ${err.message}`, variant: 'error' });
      finishProcessing(true);
    }
  }, [items, settings, outputDir, startProcessing, updateProgress, finishProcessing, addToast, addHistoryEntry, t]);

  const totalOriginal = items.reduce((sum, i) => sum + (i.size || 0), 0);
  const readyCount = items.filter((i) => i.status === 'ready').length;

  if (items.length === 0) {
    return (
      <EmptyState
        icon="📸"
        title={t('queue.empty')}
        hint={t('queue.emptyHint')}
        action={
          <div style={{ display: 'flex', gap: 'var(--spacing-sm)' }}>
            <Button variant="secondary" size="md" onClick={handleAddFiles}>
              {t('drop.btn.files')}
            </Button>
            <Button size="md" onClick={handleAddFolder}>
              {t('drop.btn.folder')}
            </Button>
          </div>
        }
      />
    );
  }

  return (
    <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: 'var(--spacing-sm)',
          padding: 'var(--spacing-md) var(--spacing-xl)',
          borderBottom: '1px solid var(--border)',
        }}>
          <span style={{ fontWeight: 600, fontSize: 'var(--font-size-md)' }}>
            {items.length} images
          </span>
          <span style={{ color: 'var(--text-tertiary)', fontSize: 'var(--font-size-sm)' }}>
            ({formatSize(totalOriginal)})
          </span>
          <div style={{ flex: 1 }} />
          <Button variant="secondary" size="sm" onClick={handleAddFiles}>{t('drop.btn.files')}</Button>
          <Button variant="secondary" size="sm" onClick={handleAddFolder}>{t('drop.btn.folder')}</Button>
        </div>

        <div style={{
          flex: 1,
          overflow: 'auto',
          padding: 'var(--spacing-lg) var(--spacing-xl)',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
          gap: 'var(--spacing-md)',
          alignContent: 'start',
        }}>
          {items.map((item) => (
            <QueueItem key={item.id} item={item} />
          ))}
        </div>

        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: 'var(--spacing-md)',
          padding: 'var(--spacing-md) var(--spacing-xl)',
          borderTop: '1px solid var(--border)',
          background: 'var(--bg)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-sm)', flex: 1 }}>
            <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)' }}>
              {t('queue.output')}:
            </span>
            <Button variant="secondary" size="sm" onClick={handleSelectOutput}>
              {outputDir ? outputDir.split('/').slice(-2).join('/') : t('queue.selectOutput')}
            </Button>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-sm)' }}>
            <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-tertiary)' }}>
              {readyCount} {t('item.ready').toLowerCase()}
            </span>
            <Button onClick={handleOptimize} disabled={!outputDir || readyCount === 0}>
              {t('queue.optimize', { count: readyCount })}
            </Button>
          </div>
        </div>
      </div>

      <aside style={{
        width: '300px',
        borderLeft: '1px solid var(--border)',
        background: 'var(--bg-surface)',
        overflow: 'auto',
        flexShrink: 0,
      }}>
        <SettingsPanel />
      </aside>
    </div>
  );
}

function formatSize(bytes) {
  if (!bytes || bytes < 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
