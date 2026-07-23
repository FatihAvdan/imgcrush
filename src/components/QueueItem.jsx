import { useEffect } from 'react';
import { useI18n } from '../i18n';
import useStore from '../store';
import Button from './ui/Button';
import Spinner from './ui/Spinner';

const MEDIA_BASE = 'media://file/';
function mediaPath(fp) {
  return `${MEDIA_BASE}${encodeURIComponent(fp)}`;
}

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

export default function QueueItem({ item }) {
  const { t } = useI18n();
  const removeItem = useStore((s) => s.removeItem);
  const openCompare = useStore((s) => s.openCompare);
  const setItemThumb = useStore((s) => s.setItemThumb);
  const setItemMetadata = useStore((s) => s.setItemMetadata);
  const selectedIds = useStore((s) => s.selectedIds);
  const toggleSelect = useStore((s) => s.toggleSelect);
  const isSelected = selectedIds.includes(item.id);

  useEffect(() => {
    if (item.thumb) return;

    let cancelled = false;
    window.api.generateThumb(item, 160).then((url) => {
      if (cancelled) return;
      if (url) setItemThumb(item.id, url);
    }).catch(() => {
      if (!cancelled) setItemThumb(item.id, null);
    });
    return () => { cancelled = true; };
  }, [item.id, item.thumb, setItemThumb]);

  useEffect(() => {
    if (item.metadata) return;
    if (item.status === 'processing') return;

    setItemMetadata(item.id, { width: 0, height: 0, loading: true });
    window.api.loadMetadata([{ fullPath: item.fullPath }]).then((metaItems) => {
      if (metaItems && metaItems.length > 0) {
        setItemMetadata(item.id, { width: metaItems[0].width, height: metaItems[0].height });
      }
    }).catch(() => {});
  }, [item.id, item.fullPath, item.metadata, item.status, setItemMetadata]);

  const handlePreview = async () => {
    openCompare(item.id);
  };

  const statusBadge = () => {
    switch (item.status) {
      case 'ready':
        return null;
      case 'processing':
        return (
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--text-accent)', fontSize: 'var(--font-size-xs)' }}>
            <Spinner size={12} color="var(--text-accent)" />
            {t('item.processing')}
          </div>
        );
      case 'done':
        return (
          <div style={{ color: 'var(--text-success)', fontSize: 'var(--font-size-xs)', fontWeight: 500 }}>
            {t('item.done')} {item.result?.newSize ? `• ${t('item.saved')} ${calcReduction(item.size, item.result.newSize)}%` : ''}
          </div>
        );
      case 'skipped':
        return (
          <div style={{ color: 'var(--text-warning)', fontSize: 'var(--font-size-xs)' }}>
            {t('item.skipped')}
          </div>
        );
      case 'error':
        return (
          <div style={{ color: 'var(--text-error)', fontSize: 'var(--font-size-xs)' }}>
            {t('item.error')} — {item.error}
          </div>
        );
      default:
        return null;
    }
  };

  const dims = item.metadata?.width ? `${item.metadata.width} × ${item.metadata.height}` : '…';
  const outDims = item.result?.outWidth ? `${item.result.outWidth} × ${item.result.outHeight}` : null;

  return (
    <div style={{
      background: 'var(--bg-surface)',
      border: isSelected ? '1px solid var(--accent)' : '1px solid var(--border)',
      borderRadius: 'var(--radius-lg)',
      overflow: 'hidden',
      transition: 'border-color var(--transition-fast), box-shadow var(--transition-fast)',
      cursor: 'pointer',
      position: 'relative',
    }}
      onClick={(e) => {
        if (e.target.closest('button')) return;
        toggleSelect(item.id);
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.borderColor = isSelected ? 'var(--accent-hover)' : 'var(--border-hover)';
        e.currentTarget.style.boxShadow = 'var(--shadow-sm)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.borderColor = isSelected ? 'var(--accent)' : 'var(--border)';
        e.currentTarget.style.boxShadow = 'none';
      }}
    >
      <div style={{
        width: '100%',
        aspectRatio: '1',
        background: 'var(--bg-input)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        position: 'relative',
      }}>
        {item.thumb ? (
          <img src={item.thumb} alt={item.name}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            onError={(e) => { e.currentTarget.style.display = 'none'; }}
          />
        ) : (
          <div style={{ fontSize: '24px', opacity: 0.15 }}>🖼</div>
        )}

        <div style={{
          position: 'absolute',
          top: '6px',
          left: '6px',
          width: '20px',
          height: '20px',
          borderRadius: 'var(--radius-sm)',
          background: isSelected ? 'var(--accent)' : 'rgba(0,0,0,0.5)',
          border: isSelected ? 'none' : '1px solid rgba(255,255,255,0.3)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#fff',
          fontSize: '11px',
          fontWeight: 600,
          transition: 'all var(--transition-fast)',
        }}>
          {isSelected ? '✓' : ''}
        </div>
      </div>

      <div style={{ padding: 'var(--spacing-sm) var(--spacing-md) var(--spacing-md)' }}>
        <div style={{
          fontSize: 'var(--font-size-sm)',
          fontWeight: 500,
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
          marginBottom: '2px',
        }} title={item.name}>
          {item.name}
        </div>

        <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-tertiary)', marginBottom: '4px' }}>
          {dims} • {formatSize(item.size)}
        </div>

        {item.result?.newSize && item.result.newSize > 0 && item.status !== 'skipped' && (
          <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-success)', marginBottom: '4px' }}>
            → {formatSize(item.result.newSize)}
            {outDims && <span style={{ color: 'var(--text-tertiary)' }}> • {outDims}</span>}
          </div>
        )}

        {statusBadge()}

        {item.status === 'ready' && (
          <div style={{ display: 'flex', gap: 'var(--spacing-xs)', marginTop: 'var(--spacing-sm)' }}>
            <Button variant="ghost" size="sm" onClick={handlePreview}
              style={{ flex: 1, fontSize: 'var(--font-size-xs)', height: '26px' }}>
              {t('item.preview')}
            </Button>
            <Button variant="ghost" size="sm" onClick={() => removeItem(item.id)}
              style={{ fontSize: 'var(--font-size-xs)', height: '26px', color: 'var(--text-error)' }}>
              {t('item.remove')}
            </Button>
          </div>
        )}

        {(item.status === 'done' || item.status === 'skipped' || item.status === 'done') && (
          <div style={{ display: 'flex', gap: 'var(--spacing-xs)', marginTop: 'var(--spacing-sm)' }}>
            <Button variant="ghost" size="sm" onClick={() => openCompare(item.id)}
              style={{ flex: 1, fontSize: 'var(--font-size-xs)', height: '26px' }}>
              {t('item.compare')}
            </Button>
            <Button variant="ghost" size="sm" onClick={() => removeItem(item.id)}
              style={{ fontSize: 'var(--font-size-xs)', height: '26px', color: 'var(--text-error)' }}>
              {t('item.remove')}
            </Button>
          </div>
        )}

        {item.status === 'error' && (
          <div style={{ display: 'flex', gap: 'var(--spacing-xs)', marginTop: 'var(--spacing-sm)' }}>
            <Button variant="ghost" size="sm" onClick={() => removeItem(item.id)}
              style={{ fontSize: 'var(--font-size-xs)', height: '26px', color: 'var(--text-error)' }}>
              {t('item.remove')}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
