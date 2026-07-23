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
      alignItems: 'center',
      justifyContent: 'center',
      padding: 'var(--spacing-3xl)',
    }}>
      <div style={{
        width: '100%',
        maxWidth: '480px',
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--spacing-xl)',
      }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 600, marginBottom: 'var(--spacing-xs)' }}>
            {t('progress.title')}
          </div>
          <div style={{ fontSize: 'var(--font-size-md)', color: 'var(--text-secondary)' }}>
            {t('progress.status', { done: progress.done, total: progress.total })}
          </div>
        </div>

        <ProgressBar
          value={progress.done}
          max={progress.total}
          height={6}
        />

        {progress.currentFile && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 'var(--spacing-sm)',
            justifyContent: 'center',
            color: 'var(--text-tertiary)',
            fontSize: 'var(--font-size-sm)',
          }}>
            <Spinner size={12} />
            {t('progress.current', { name: progress.currentFile })}
          </div>
        )}

        <div style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 'var(--spacing-md)',
          background: 'var(--bg-surface)',
          borderRadius: 'var(--radius-lg)',
          padding: 'var(--spacing-xl)',
          border: '1px solid var(--border)',
        }}>
          <div>
            <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-tertiary)', marginBottom: '2px' }}>
              {t('progress.originalSize')}
            </div>
            <div style={{ fontSize: 'var(--font-size-lg)', fontWeight: 600 }}>
              {formatSize(progress.originalSum)}
            </div>
          </div>
          <div>
            <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-tertiary)', marginBottom: '2px' }}>
              {t('progress.outputSize')}
            </div>
            <div style={{ fontSize: 'var(--font-size-lg)', fontWeight: 600, color: 'var(--text-success)' }}>
              {formatSize(progress.outputSum)}
            </div>
          </div>
          <div style={{ gridColumn: '1 / -1' }}>
            <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-tertiary)', marginBottom: '2px' }}>
              {t('progress.saved')}
            </div>
            <div style={{ fontSize: 'var(--font-size-md)', fontWeight: 500, color: 'var(--text-success)' }}>
              {progress.originalSum > 0
                ? `${formatSize(progress.originalSum - progress.outputSum)} (-${savedPct}%)`
                : '—'}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <Button
            variant="danger"
            size="lg"
            onClick={handleCancel}
            disabled={cancelling}
          >
            {cancelling ? t('progress.cancelling') : t('progress.cancel')}
          </Button>
        </div>
      </div>
    </div>
  );
}
