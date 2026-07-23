import { useI18n } from '../i18n';
import useStore from '../store';
import Button from './ui/Button';
import ProgressBar from './ui/ProgressBar';
import Spinner from './ui/Spinner';

function formatSize(bytes) {
  if (!bytes || bytes < 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function Processing() {
  const { t } = useI18n();
  const progress = useStore((s) => s.progress);
  const cancelling = useStore((s) => s.cancelling);
  const cancelProcessing = useStore((s) => s.cancelProcessing);
  const items = useStore((s) => s.items);

  const handleCancel = () => {
    window.api.cancelProcess();
    cancelProcessing();
  };

  const savedPct = progress.originalSum > 0
    ? ((1 - progress.outputSum / progress.originalSum) * 100).toFixed(1)
    : 0;

  return (
    <div style={{
      flex: 1,
      display: 'flex',
      flexDirection: 'column',
      overflow: 'hidden',
    }}>
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: 'var(--spacing-md)',
        padding: 'var(--spacing-md) var(--spacing-xl)',
        borderBottom: '1px solid var(--border)',
        flexShrink: 0,
      }}>
        <div>
          <div style={{ fontSize: 'var(--font-size-md)', fontWeight: 600 }}>
            {t('progress.title')}
          </div>
          <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-tertiary)' }}>
            {t('progress.status', { done: progress.done, total: progress.total })}
          </div>
        </div>
        <div style={{ flex: 1 }} />
        <div style={{ display: 'flex', gap: 'var(--spacing-lg)', fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)' }}>
          <span>{formatSize(progress.originalSum)} → {formatSize(progress.outputSum)}</span>
          {savedPct > 0 && <span style={{ color: 'var(--text-success)' }}>-{savedPct}%</span>}
        </div>
        <Button variant="danger" size="sm" onClick={handleCancel} disabled={cancelling}>
          {cancelling ? t('progress.cancelling') : t('progress.cancel')}
        </Button>
      </div>

      <div style={{ padding: 'var(--spacing-sm) var(--spacing-xl)', flexShrink: 0 }}>
        <ProgressBar value={progress.done} max={progress.total} height={4} />
      </div>

      <div style={{
        flex: 1,
        overflow: 'auto',
        padding: 'var(--spacing-lg) var(--spacing-xl)',
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))',
        gap: 'var(--spacing-sm)',
        alignContent: 'start',
      }}>
        {items.map((item) => {
          let statusIcon = null;
          let statusColor = 'var(--text-tertiary)';

          if (item.status === 'processing') {
            statusIcon = <Spinner size={14} color="var(--text-accent)" />;
            statusColor = 'var(--text-accent)';
          } else if (item.status === 'done' || item.status === 'skipped') {
            statusIcon = <span style={{ fontSize: '14px' }}>✓</span>;
            statusColor = 'var(--text-success)';
          } else if (item.status === 'error') {
            statusIcon = <span style={{ fontSize: '14px' }}>✕</span>;
            statusColor = 'var(--text-error)';
          }

          return (
            <div key={item.id} style={{
              display: 'flex',
              alignItems: 'center',
              gap: 'var(--spacing-sm)',
              padding: 'var(--spacing-sm)',
              background: 'var(--bg-surface)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-md)',
            }}>
              <div style={{
                width: '40px',
                height: '40px',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--bg-input)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                overflow: 'hidden',
                flexShrink: 0,
              }}>
                {item.thumb ? (
                  <img src={item.thumb} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                  <span style={{ fontSize: '16px', opacity: 0.2 }}>🖼</span>
                )}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{
                  fontSize: 'var(--font-size-xs)',
                  fontWeight: 500,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}>
                  {item.name}
                </div>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  fontSize: 'var(--font-size-xs)',
                  color: statusColor,
                  marginTop: '2px',
                }}>
                  {statusIcon}
                  <span>
                    {item.status === 'processing' ? t('item.processing')
                      : item.status === 'done' ? `${t('item.done')} ${item.result?.newSize ? formatSize(item.result.newSize) : ''}`
                      : item.status === 'skipped' ? t('item.skipped')
                      : item.status === 'error' ? t('item.error')
                      : ''}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
