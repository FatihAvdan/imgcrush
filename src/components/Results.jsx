import { useI18n } from '../i18n';
import useStore from '../store';
import Button from './ui/Button';

function formatSize(bytes) {
  if (!bytes || bytes < 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function Results() {
  const { t } = useI18n();
  const items = useStore((s) => s.items);
  const outputDir = useStore((s) => s.outputDir);
  const setScreen = useStore((s) => s.setScreen);
  const resetForRetry = useStore((s) => s.resetForRetry);
  const clearItems = useStore((s) => s.clearItems);
  const progress = useStore((s) => s.progress);

  const doneCount = items.filter((i) => i.status === 'done' || i.status === 'skipped').length;
  const errorCount = items.filter((i) => i.status === 'error').length;
  const totalOriginal = items.reduce((sum, i) => sum + (i.size || 0), 0);
  const totalOutput = items.reduce((sum, i) => sum + ((i.result?.newSize) || (i.status === 'skipped' ? i.size : 0)), 0);
  const savedPct = totalOriginal > 0 ? ((1 - totalOutput / totalOriginal) * 100).toFixed(1) : 0;
  const avgCompression = doneCount > 0
    ? items.filter((i) => i.status === 'done').reduce((sum, i) => sum + (1 - (i.result?.newSize || i.size) / i.size) * 100, 0) / doneCount
    : 0;

  const handleOpenOutput = () => {
    if (outputDir) window.api.openPath(outputDir);
  };

  const handleRetry = () => {
    resetForRetry();
    setScreen('queue');
  };

  return (
    <div style={{
      flex: 1,
      overflow: 'auto',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 'var(--spacing-3xl)',
    }}>
      <div style={{
        width: '100%',
        maxWidth: '520px',
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--spacing-xl)',
      }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '48px', marginBottom: 'var(--spacing-md)' }}>✅</div>
          <div style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 600, marginBottom: 'var(--spacing-xs)' }}>
            {t('results.done', { count: doneCount })}
          </div>
          {errorCount > 0 && (
            <div style={{ fontSize: 'var(--font-size-md)', color: 'var(--text-error)' }}>
              {t('results.failed', { count: errorCount })}
            </div>
          )}
        </div>

        <div style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 'var(--spacing-md)',
          background: 'var(--bg-surface)',
          borderRadius: 'var(--radius-lg)',
          padding: 'var(--spacing-xl)',
          border: '1px solid var(--border)',
        }}>
          <Stat label={t('results.totalFiles')} value={items.length} />
          <Stat label={t('results.processed')} value={doneCount} color="var(--text-success)" />
          <Stat label={t('results.originalSize')} value={formatSize(totalOriginal)} />
          <Stat label={t('results.outputSize')} value={formatSize(totalOutput)} color="var(--text-success)" />
          <Stat label={t('results.saved')} value={totalOriginal > 0 ? `${formatSize(totalOriginal - totalOutput)} (-${savedPct}%)` : '—'} color="var(--text-success)" />
          <Stat label={t('results.avgCompression')} value={`${avgCompression.toFixed(1)}%`} color="var(--text-accent)" />
        </div>

        <div style={{ display: 'flex', justifyContent: 'center', gap: 'var(--spacing-sm)', flexWrap: 'wrap' }}>
          <Button variant="secondary" size="md" onClick={() => setScreen('queue')}>
            {t('results.back')}
          </Button>
          <Button variant="secondary" size="md" onClick={handleOpenOutput}>
            {t('results.openOutput')}
          </Button>
          {errorCount > 0 && (
            <Button size="md" onClick={handleRetry}>
              {t('results.retryFailed')}
            </Button>
          )}
          <Button variant="ghost" size="md" onClick={clearItems}>
            {t('results.processMore')}
          </Button>
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value, color }) {
  return (
    <div>
      <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-tertiary)', marginBottom: '2px' }}>
        {label}
      </div>
      <div style={{ fontSize: 'var(--font-size-lg)', fontWeight: 600, color: color || 'var(--text-primary)' }}>
        {value}
      </div>
    </div>
  );
}
