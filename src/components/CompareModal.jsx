import { useState, useEffect } from 'react';
import { useI18n } from '../i18n';
import useStore from '../store';
import Button from './ui/Button';
import CompareSlider from './CompareSlider';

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

export default function CompareModal() {
  const { t } = useI18n();
  const compareItemId = useStore((s) => s.compareItemId);
  const closeCompare = useStore((s) => s.closeCompare);
  const item = useStore((s) => s.items.find((i) => i.id === compareItemId));

  const [preview, setPreview] = useState(null);
  const settings = useStore((s) => s.settings);
  const outputDir = useStore((s) => s.outputDir);

  useEffect(() => {
    if (!item) return;
    setPreview(null);
    window.api.preview(
      { fullPath: item.fullPath, relativePath: item.relativePath, name: item.name, size: item.size },
      { ...settings, outputDir }
    ).then((r) => {
      setPreview(r);
    }).catch(() => {});
  }, [item?.id, settings, outputDir]);

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') closeCompare(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [closeCompare]);

  if (!item) return null;

  const originalUrl = mediaPath(item.fullPath);
  const processedUrl = preview?.previewUrl || null;
  const hasResult = item.result?.newSize || preview?.stats?.newSize;

  const resultStats = preview?.stats || item.result || {};
  const originalSize = resultStats.originalSize || item.size;
  const newSize = resultStats.newSize;
  const origDims = `${resultStats.width || item.metadata?.width || '…'} × ${resultStats.height || item.metadata?.height || '…'}`;
  const outDims = resultStats.outWidth ? `${resultStats.outWidth} × ${resultStats.outHeight}` : '—';
  const outFormat = resultStats.format || '—';

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1000,
        background: 'var(--bg-overlay)',
        display: 'flex',
        flexDirection: 'column',
        animation: 'fadeIn 150ms ease',
      }}
      onClick={(e) => { if (e.target === e.currentTarget) closeCompare(); }}
    >
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 'var(--spacing-md) var(--spacing-xl)',
        background: 'var(--bg)',
        borderBottom: '1px solid var(--border)',
        flexShrink: 0,
        WebkitAppRegion: 'no-drag',
      }}>
        <div style={{ fontSize: 'var(--font-size-md)', fontWeight: 600 }}>
          {t('compare.title')}: {item.name}
          {newSize > 0 && (
            <span style={{ color: 'var(--text-success)', marginLeft: 'var(--spacing-md)', fontWeight: 400 }}>
              {t('compare.saved')}: {calcReduction(originalSize, newSize)}%
            </span>
          )}
        </div>

        <Button variant="ghost" size="sm" onClick={closeCompare}>
          ✕
        </Button>
      </div>

      <CompareSlider
        originalUrl={originalUrl}
        processedUrl={processedUrl || originalUrl}
        originalLabel={t('compare.original')}
        processedLabel={t('compare.processed')}
        savedPct={hasResult ? calcReduction(originalSize, newSize) : 0}
      />

      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 'var(--spacing-3xl)',
        padding: 'var(--spacing-md) var(--spacing-xl)',
        background: 'var(--bg)',
        borderTop: '1px solid var(--border)',
        fontSize: 'var(--font-size-sm)',
        flexShrink: 0,
        flexWrap: 'wrap',
      }}>
        <div>
          <span style={{ color: 'var(--text-tertiary)' }}>{t('compare.original')}:</span>{' '}
          <span style={{ fontWeight: 500 }}>{origDims}</span>
          <span style={{ margin: '0 8px', color: 'var(--border)' }}>|</span>
          <span style={{ fontWeight: 500 }}>{formatSize(originalSize)}</span>
        </div>
        <div>
          <span style={{ color: 'var(--text-tertiary)' }}>{t('compare.processed')}:</span>{' '}
          <span style={{ fontWeight: 500, color: 'var(--text-success)' }}>{outDims}</span>
          <span style={{ margin: '0 8px', color: 'var(--border)' }}>|</span>
          <span style={{ fontWeight: 500, color: 'var(--text-success)' }}>{newSize ? formatSize(newSize) : '—'}</span>
          {newSize > 0 && (
            <>
              <span style={{ margin: '0 8px', color: 'var(--border)' }}>|</span>
              <span style={{ fontWeight: 600, color: 'var(--text-success)' }}>-{calcReduction(originalSize, newSize)}%</span>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
