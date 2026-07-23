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

  const [mode, setMode] = useState('side-by-side');
  const [showOriginal, setShowOriginal] = useState(false);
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

        <div style={{ display: 'flex', gap: '4px' }}>
          <Button variant={mode === 'side-by-side' ? 'secondary' : 'ghost'} size="sm" onClick={() => setMode('side-by-side')}>
            {t('compare.mode.sideBySide')}
          </Button>
          <Button variant={mode === 'split' ? 'secondary' : 'ghost'} size="sm" onClick={() => setMode('split')}>
            {t('compare.mode.split')}
          </Button>
          <Button variant={mode === 'toggle' ? 'secondary' : 'ghost'} size="sm" onClick={() => setMode('toggle')}>
            {t('compare.mode.toggle')}
          </Button>
          <Button variant="ghost" size="sm" onClick={closeCompare} style={{ marginLeft: 'var(--spacing-sm)' }}>
            ✕
          </Button>
        </div>
      </div>

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {mode === 'side-by-side' && (
          <div style={{ flex: 1, display: 'flex', gap: '1px' }}>
            <Pane label={t('compare.original')} url={originalUrl} dims={origDims} size={formatSize(originalSize)} format={item.name?.split('.').pop()} />
            <Pane label={t('compare.processed')} url={processedUrl || originalUrl} dims={outDims} size={newSize ? formatSize(newSize) : '—'} format={outFormat} />
          </div>
        )}

        {mode === 'split' && (
          <CompareSlider
            originalUrl={originalUrl}
            processedUrl={processedUrl || originalUrl}
            originalLabel={t('compare.original')}
            processedLabel={t('compare.processed')}
            savedPct={hasResult ? calcReduction(originalSize, newSize) : 0}
          />
        )}

        {mode === 'toggle' && (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 'var(--spacing-lg)' }}>
            <Button
              size="lg"
              onClick={() => setShowOriginal(!showOriginal)}
            >
              {showOriginal ? `← ${t('compare.original')}` : `${t('compare.processed')} →`}
            </Button>

            <div style={{
              flex: 1,
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'hidden',
            }}>
              <img
                src={showOriginal ? originalUrl : (processedUrl || originalUrl)}
                alt={showOriginal ? 'Original' : 'Processed'}
                style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
                draggable={false}
              />
            </div>
          </div>
        )}
      </div>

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

function Pane({ label, url, dims, size, format }) {
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', background: 'var(--bg)' }}>
      <div style={{
        padding: 'var(--spacing-xs) var(--spacing-md)',
        fontSize: 'var(--font-size-xs)',
        color: 'var(--text-secondary)',
        borderBottom: '1px solid var(--border)',
        textAlign: 'center',
        fontWeight: 500,
      }}>
        {label}
      </div>
      <div style={{
        flex: 1,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'var(--bg-input)',
        overflow: 'hidden',
      }}>
        <img
          src={url}
          alt={label}
          style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
          draggable={false}
          onError={(e) => { e.currentTarget.style.opacity = '0.2'; }}
        />
      </div>
      <div style={{
        padding: 'var(--spacing-xs) var(--spacing-md)',
        fontSize: 'var(--font-size-xs)',
        color: 'var(--text-tertiary)',
        borderTop: '1px solid var(--border)',
        textAlign: 'center',
      }}>
        {dims} • {format?.toUpperCase()} • {size}
      </div>
    </div>
  );
}
