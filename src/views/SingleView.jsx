import { useState, useCallback, useRef, useEffect } from 'react';
import { useI18n } from '../i18n';
import useStore from '../store';
import Button from '../components/ui/Button';
import Spinner from '../components/ui/Spinner';
import CompareSlider from '../components/CompareSlider';
import SettingsPanel from '../components/SettingsPanel';

const MEDIA_BASE = 'media://file/';
function mediaPath(fp) { return `${MEDIA_BASE}${encodeURIComponent(fp)}`; }

function formatSize(bytes) {
  if (!bytes || bytes < 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function calcReduction(orig, sz) {
  if (!orig || orig <= 0) return 0;
  return ((1 - sz / orig) * 100).toFixed(1);
}

export default function SingleView() {
  const { t } = useI18n();
  const single = useStore((s) => s.single);
  const settings = useStore((s) => s.settings);
  const setSingleItem = useStore((s) => s.setSingleItem);
  const startSingleProcess = useStore((s) => s.startSingleProcess);
  const finishSingleProcess = useStore((s) => s.finishSingleProcess);
  const resetSingle = useStore((s) => s.resetSingle);
  const addToast = useStore((s) => s.addToast);
  const addHistoryEntry = useStore((s) => s.addHistoryEntry);
  const outputDir = useStore((s) => s.outputDir);
  const [dragover, setDragover] = useState(false);
  const counter = useRef(0);
  const [preview, setPreview] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [useCustomDir, setUseCustomDir] = useState(false);
  const [customOutputDir, setCustomOutputDir] = useState(null);
  const previewTimer = useRef(null);
  const previewId = useRef(0);
  const lastItemId = useRef(null);

  const buildConfig = useCallback(() => ({
    ...settings,
    mode: settings.maxSizeKB ? 'targetSize' : 'quality',
    outputDir: null,
    naming: { suffix: '', prefix: '' },
  }), [settings]);

  const generatePreview = useCallback(async (item, config, id) => {
    setPreviewLoading(true);
    try {
      const file = {
        fullPath: item.fullPath,
        relativePath: item.relativePath || item.name,
        name: item.name,
        size: item.size,
      };
      if (!window.api || !window.api.preview) {
        console.error('[SingleView] window.api.preview not available');
        if (id === previewId.current) setPreviewLoading(false);
        return;
      }
      console.log('[SingleView] preview for', file.name);
      const r = await window.api.preview(file, config);
      console.log('[SingleView] preview ok, url:', r?.previewUrl);
      if (id === previewId.current) {
        setPreview(r);
        setPreviewLoading(false);
      }
    } catch (err) {
      console.error('[SingleView] preview failed:', err?.message || err);
      if (id === previewId.current) {
        setPreviewLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const item = single.item;
    if (!item || single.status === 'empty' || single.status === 'processing') return;

    const itemChanged = item.id !== lastItemId.current;
    lastItemId.current = item.id;

    if (previewTimer.current) clearTimeout(previewTimer.current);

    const id = ++previewId.current;
    const config = buildConfig();
    const delay = itemChanged ? 0 : 300;

    if (delay === 0) {
      setPreview(null);
      generatePreview(item, config, id);
    } else {
      previewTimer.current = setTimeout(() => {
        generatePreview(item, config, id);
      }, delay);
    }

    return () => {
      if (previewTimer.current) clearTimeout(previewTimer.current);
    };
  }, [
    single.item?.id,
    single.status,
    settings.quality,
    settings.format,
    settings.maxSizeKB,
    settings.minQuality,
    settings.maxWidth,
    settings.maxHeight,
    settings.preserveAspect,
    settings.compressionLevel,
    settings.lossless,
    settings.resizeMode,
    settings.resizePercent,
    settings.namingSuffix,
    settings.namingPrefix,
    settings.overwrite,
    settings.presetId,
    buildConfig,
    generatePreview,
  ]);

  const handleDragIn = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    counter.current++;
    if (e.dataTransfer?.types?.includes('Files')) setDragover(true);
  }, []);

  const handleDragOut = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    counter.current--;
    if (counter.current <= 0) { counter.current = 0; setDragover(false); }
  }, []);

  const handleDrop = useCallback(async (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragover(false);
    counter.current = 0;
    const files = e.dataTransfer?.files;
    if (!files || files.length === 0) return;
    const f = files[0];
    if (f.path) {
      const items = await window.api.scan([f.path], false);
      if (items.length === 0) {
        addToast({ message: t('toast.noImages'), variant: 'error' });
        return;
      }
      setPreview(null);
      setSingleItem(items[0]);
    }
  }, [addToast, setSingleItem, t]);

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

  const handleSelectImage = async () => {
    try {
      const paths = await window.api.selectFiles();
      if (!paths || paths.length === 0) return;
      const items = await window.api.scan([paths[0]], false);
      if (items.length === 0) {
        addToast({ message: t('toast.noImages'), variant: 'error' });
        return;
      }
      setPreview(null);
      setSingleItem(items[0]);
    } catch (err) {
      addToast({ message: `${t('toast.error')}: ${err.message}`, variant: 'error' });
    }
  };

  const handleSelectOutputDir = async () => {
    const dir = await window.api.selectOutputDir();
    if (dir) setCustomOutputDir(dir);
  };

  const handleConvert = async () => {
    if (!single.item) return;

    const outDir = useCustomDir ? (customOutputDir || outputDir) : null;
    if (useCustomDir && !outDir) {
      addToast({ message: t('toast.noOutput'), variant: 'error' });
      return;
    }

    const naming = settings.overwrite
      ? { prefix: '', suffix: '', overwrite: true }
      : { prefix: settings.namingPrefix || '', suffix: settings.namingSuffix || '-min', overwrite: false };

    const config = {
      ...settings,
      outputDir: outDir || null,
      naming,
      overwrite: settings.overwrite,
      mode: settings.maxSizeKB ? 'targetSize' : 'quality',
    };

    const file = {
      fullPath: single.item.fullPath,
      relativePath: single.item.relativePath,
      name: single.item.name,
      size: single.item.size,
    };

    setCancelling(false);
    startSingleProcess();

    try {
      const { results } = await window.api.process([file], config);
      const result = results[0];
      finishSingleProcess(result);

      if (result.status === 'error') {
        addToast({ message: `${t('toast.error')}: ${result.error}`, variant: 'error' });
      } else {
        const savedPct = calcReduction(result.originalSize, result.newSize);

        addToast({
          message: `${t('single.toast.done')} (${formatSize(result.originalSize)} → ${formatSize(result.newSize)}, -${savedPct}%)`,
          variant: 'success',
        });

        addHistoryEntry({
          id: Date.now().toString(),
          date: new Date().toISOString(),
          type: 'single',
          fileCount: 1,
          successCount: 1,
          failCount: 0,
          originalBytes: result.originalSize,
          outputBytes: result.newSize,
          outputDir: outDir || pathDirname(single.item.fullPath),
          fileName: single.item.name,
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
      }
    } catch (err) {
      finishSingleProcess({ status: 'error', error: err.message });
      addToast({ message: `${t('toast.error')}: ${err.message}`, variant: 'error' });
    }
  };

  const handleCancel = () => {
    window.api.cancelProcess();
    setCancelling(true);
  };

  const handleNewImage = () => {
    setPreview(null);
    resetSingle();
  };

  const handleShowInFolder = () => {
    if (single.result?.outputPath) {
      window.api.showInFolder(single.result.outputPath);
    }
  };

  if (single.status === 'empty' || !single.item) {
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
          maxWidth: '480px',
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
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 'var(--spacing-lg)',
            transition: 'all var(--transition-base)',
          }}>
            <div style={{
              fontSize: '56px',
              opacity: dragover ? 1 : 0.25,
              transition: 'opacity var(--transition-base)',
            }}>🖼</div>
            <div style={{ fontSize: 'var(--font-size-xl)', fontWeight: 600, color: 'var(--text-primary)', textAlign: 'center' }}>
              {t('single.drop.title')}
            </div>
            <div style={{ fontSize: 'var(--font-size-md)', color: 'var(--text-tertiary)' }}>
              {t('single.drop.subtitle')}
            </div>
            <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-tertiary)', opacity: 0.5 }}>
              {t('drop.formats')}
            </div>
          </div>
          <Button size="lg" onClick={handleSelectImage}>
            📷 {t('single.selectImage')}
          </Button>
        </div>
      </div>
    );
  }

  const { item, result } = single;
  const isProcessing = single.status === 'processing';
  const isDone = single.status === 'done';

  const originalUrl = mediaPath(item.fullPath);
  const processedUrl = preview?.previewUrl || null;
  const resultStats = result || {};
  const previewStats = preview?.stats || {};
  const newSize = isDone ? resultStats.newSize : previewStats.newSize;
  const origDims = `${previewStats.width || item.metadata?.width || '…'} × ${previewStats.height || item.metadata?.height || '…'}`;
  const outDims = (isDone ? resultStats.outWidth : previewStats.outWidth)
    ? `${isDone ? resultStats.outWidth : previewStats.outWidth} × ${isDone ? resultStats.outHeight : previewStats.outHeight}`
    : '—';
  const outFormat = isDone ? resultStats.format : previewStats.format || '—';
  const savedPct = newSize ? calcReduction(item.size, newSize) : 0;

  return (
    <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
      <div style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        background: 'var(--bg)',
        minWidth: 0,
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          padding: 'var(--spacing-sm) var(--spacing-xl)',
          borderBottom: '1px solid var(--border)',
          gap: 'var(--spacing-md)',
          flexShrink: 0,
        }}>
          <span style={{ fontSize: 'var(--font-size-sm)', fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {item.name}
          </span>
          <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-tertiary)', whiteSpace: 'nowrap' }}>
            {origDims} • {formatSize(item.size)}
          </span>
          {!isDone && previewLoading && (
            <span style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 'var(--spacing-xs)', fontSize: 'var(--font-size-xs)', color: 'var(--text-tertiary)' }}>
              <Spinner size={10} color="var(--text-tertiary)" />
              {t('single.generatingPreview')}
            </span>
          )}
        </div>

        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', position: 'relative', overflow: 'hidden' }}>
          {isProcessing && (
            <div style={{
              position: 'absolute',
              inset: 0,
              zIndex: 10,
              background: 'var(--bg-overlay)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 'var(--spacing-lg)',
            }}>
              <Spinner size={32} color="var(--accent)" />
              <div style={{ fontSize: 'var(--font-size-md)', color: 'var(--text-secondary)' }}>
                {t('single.converting')}
              </div>
              <Button variant="danger" size="md" onClick={handleCancel} disabled={cancelling}>
                {cancelling ? t('progress.cancelling') : t('progress.cancel')}
              </Button>
            </div>
          )}

          <CompareSlider
            originalUrl={originalUrl}
            processedUrl={processedUrl || originalUrl}
            originalLabel={t('compare.original')}
            processedLabel={processedUrl ? (isDone ? t('compare.processed') : t('single.preview')) : t('single.generatingPreview')}
            savedPct={savedPct}
          />

          {(isDone || newSize > 0) && (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 'var(--spacing-2xl)',
              padding: 'var(--spacing-sm) var(--spacing-xl)',
              borderTop: '1px solid var(--border)',
              fontSize: 'var(--font-size-sm)',
              flexShrink: 0,
              flexWrap: 'wrap',
              background: 'var(--bg)',
            }}>
              <div>
                <span style={{ color: 'var(--text-tertiary)' }}>{t('compare.dimensions')}:</span>{' '}
                <span style={{ fontWeight: 500 }}>{origDims} → </span>
                <span style={{ fontWeight: 500, color: 'var(--text-success)' }}>{outDims}</span>
              </div>
              <div>
                <span style={{ color: 'var(--text-tertiary)' }}>{t('compare.size')}:</span>{' '}
                <span style={{ fontWeight: 500 }}>{formatSize(item.size)} → </span>
                <span style={{ fontWeight: 500, color: 'var(--text-success)' }}>{newSize ? formatSize(newSize) : '—'}</span>
              </div>
              <div>
                <span style={{ color: 'var(--text-tertiary)' }}>{t('compare.format')}:</span>{' '}
                <span style={{ fontWeight: 500, color: 'var(--text-accent)' }}>{outFormat.toUpperCase()}</span>
              </div>
              {savedPct > 0 && (
                <div>
                  <span style={{ fontWeight: 600, color: 'var(--text-success)' }}>
                    -{savedPct}%
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <aside style={{
        width: '300px',
        borderLeft: '1px solid var(--border)',
        background: 'var(--bg-surface)',
        overflow: 'auto',
        flexShrink: 0,
      }}>
        <div style={{
          padding: 'var(--spacing-md) var(--spacing-xl)',
          borderBottom: '1px solid var(--border)',
        }}>
          <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-tertiary)', marginBottom: '2px' }}>
            {t('single.file')}
          </div>
          <div style={{
            fontSize: 'var(--font-size-sm)',
            fontWeight: 500,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            marginBottom: '2px',
          }}>
            {item.name}
          </div>
          <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-tertiary)' }}>
            {origDims} • {formatSize(item.size)}
          </div>
        </div>

        <SettingsPanel />

        <div style={{
          padding: 'var(--spacing-xl)',
          borderTop: '1px solid var(--border)',
        }}>
          <div style={{ marginBottom: 'var(--spacing-md)' }}>
            <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)', marginBottom: 'var(--spacing-sm)' }}>
              {t('single.output')}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-sm)' }}>
              <label style={{
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--spacing-sm)',
                fontSize: 'var(--font-size-sm)',
                cursor: 'pointer',
                color: !useCustomDir ? 'var(--text-primary)' : 'var(--text-secondary)',
              }}>
                <input
                  type="radio"
                  checked={!useCustomDir}
                  onChange={() => setUseCustomDir(false)}
                  style={{ accentColor: 'var(--accent)' }}
                />
                {t('single.outputNextToOriginal')}
              </label>
              <label style={{
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--spacing-sm)',
                fontSize: 'var(--font-size-sm)',
                cursor: 'pointer',
                color: useCustomDir ? 'var(--text-primary)' : 'var(--text-secondary)',
              }}>
                <input
                  type="radio"
                  checked={useCustomDir}
                  onChange={() => setUseCustomDir(true)}
                  style={{ accentColor: 'var(--accent)' }}
                />
                {t('single.outputChooseFolder')}
              </label>
              {useCustomDir && (
                <Button variant="secondary" size="sm" onClick={handleSelectOutputDir} style={{ marginLeft: '22px' }}>
                  {customOutputDir ? customOutputDir.split('/').slice(-2).join('/') : t('queue.selectOutput')}
                </Button>
              )}
            </div>
          </div>

          {isDone ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-sm)' }}>
              <Button onClick={handleShowInFolder} style={{ width: '100%' }}>
                📂 {t('single.showInFolder')}
              </Button>
              <Button variant="secondary" onClick={handleNewImage} style={{ width: '100%' }}>
                {t('single.newImage')}
              </Button>
            </div>
          ) : (
            <Button
              size="lg"
              onClick={handleConvert}
              disabled={single.status !== 'ready'}
              style={{ width: '100%', height: '48px', fontSize: 'var(--font-size-lg)', fontWeight: 600 }}
            >
              {single.status === 'error' ? '⚠ ' : ''}{t('single.convert')}
            </Button>
          )}

          {single.status === 'error' && result?.error && (
            <div style={{
              marginTop: 'var(--spacing-md)',
              padding: 'var(--spacing-md)',
              background: 'var(--error-muted)',
              borderRadius: 'var(--radius-sm)',
              color: 'var(--text-error)',
              fontSize: 'var(--font-size-sm)',
            }}>
              {result.error}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}

function pathDirname(fp) {
  return fp.split('/').slice(0, -1).join('/') || '/';
}
