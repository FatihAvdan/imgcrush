import { useEffect } from 'react';
import { useI18n } from '../i18n';
import useStore from '../store';
import Button from '../components/ui/Button';
import EmptyState from '../components/ui/EmptyState';

function formatSize(bytes) {
  if (!bytes || bytes < 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(dateStr) {
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return dateStr;
  }
}

function settingsSummary(s, t) {
  const parts = [];
  if (s.presetId && s.presetId !== 'custom') {
    parts.push(t(`preset.${s.presetId}`) || s.presetId);
  }
  if (s.format && s.format !== 'auto') parts.push(s.format.toUpperCase());
  if (s.quality) parts.push(`Q${s.quality}`);
  if (s.maxSizeKB) parts.push(`${s.maxSizeKB}KB`);
  if (s.resizeMode && s.resizeMode !== 'original') {
    if (s.resizeMode === 'percent') parts.push(`%${s.resizePercent}`);
    else parts.push(t(`settings.resizeMode.${s.resizeMode}`));
  }
  if (s.lossless) parts.push(t('settings.lossless'));
  return parts.length > 0 ? parts.join(' · ') : t('settings.presets');
}

export default function HistoryView() {
  const { t } = useI18n();
  const history = useStore((s) => s.history);
  const setHistory = useStore((s) => s.setHistory);
  const clearHistory = useStore((s) => s.clearHistory);

  useEffect(() => {
    if (window.api && window.api.loadHistory) {
      window.api.loadHistory().then((data) => {
        if (data) setHistory(data);
      }).catch(() => {});
    }
  }, [setHistory]);

  return (
    <div style={{
      flex: 1,
      overflow: 'auto',
    }}>
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 'var(--spacing-lg) var(--spacing-xl)',
        borderBottom: '1px solid var(--border)',
      }}>
        <div>
          <span style={{ fontSize: 'var(--font-size-lg)', fontWeight: 600 }}>
            {t('history.title')}
          </span>
          {history.length > 0 && (
            <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-tertiary)', marginLeft: 'var(--spacing-sm)' }}>
              {history.length} {t('history.sessions')}
            </span>
          )}
        </div>
        {history.length > 0 && (
          <Button variant="ghost" size="sm" onClick={clearHistory} style={{ color: 'var(--text-error)' }}>
            {t('history.clear')}
          </Button>
        )}
      </div>

      {history.length === 0 ? (
        <EmptyState
          icon="🕐"
          title={t('history.empty')}
          hint={t('history.emptyHint')}
        />
      ) : (
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 'var(--spacing-md)',
          padding: 'var(--spacing-xl)',
          maxWidth: '680px',
          margin: '0 auto',
        }}>
          {history.map((entry) => {
            const saved = entry.originalBytes - entry.outputBytes;
            const savedPct = entry.originalBytes > 0
              ? ((saved / entry.originalBytes) * 100).toFixed(1)
              : 0;

            return (
              <div key={entry.id} style={{
                background: 'var(--bg-surface)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-lg)',
                padding: 'var(--spacing-lg)',
                transition: 'border-color var(--transition-fast)',
              }}
                onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'var(--border-hover)'; }}
                onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'var(--border)'; }}
              >
                <div style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  justifyContent: 'space-between',
                  marginBottom: 'var(--spacing-md)',
                }}>
                  <div>
                    <div style={{
                      fontSize: 'var(--font-size-md)',
                      fontWeight: 600,
                      marginBottom: '2px',
                    }}>
                      {entry.type === 'single'
                        ? t('history.type.single')
                        : t('history.type.batch')
                      }
                      {entry.fileName && (
                        <span style={{ fontWeight: 400, color: 'var(--text-secondary)', marginLeft: 'var(--spacing-sm)' }}>
                          — {entry.fileName}
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-tertiary)' }}>
                      {formatDate(entry.date)}
                    </div>
                  </div>

                  <span style={{
                    fontSize: 'var(--font-size-xs)',
                    padding: '2px 8px',
                    borderRadius: 'var(--radius-full)',
                    background: entry.type === 'single' ? 'var(--accent-muted)' : 'var(--success-muted)',
                    color: entry.type === 'single' ? 'var(--text-accent)' : 'var(--text-success)',
                    fontWeight: 500,
                  }}>
                    {entry.type === 'single' ? '1:1' : `${entry.fileCount}×`}
                  </span>
                </div>

                <div style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr 1fr',
                  gap: 'var(--spacing-md)',
                  marginBottom: 'var(--spacing-md)',
                  fontSize: 'var(--font-size-sm)',
                }}>
                  <div>
                    <div style={{ color: 'var(--text-tertiary)', fontSize: 'var(--font-size-xs)', marginBottom: '2px' }}>
                      {t('results.originalSize')}
                    </div>
                    <div style={{ fontWeight: 500 }}>{formatSize(entry.originalBytes)}</div>
                  </div>
                  <div>
                    <div style={{ color: 'var(--text-tertiary)', fontSize: 'var(--font-size-xs)', marginBottom: '2px' }}>
                      {t('results.outputSize')}
                    </div>
                    <div style={{ fontWeight: 500, color: 'var(--text-success)' }}>{formatSize(entry.outputBytes)}</div>
                  </div>
                  <div>
                    <div style={{ color: 'var(--text-tertiary)', fontSize: 'var(--font-size-xs)', marginBottom: '2px' }}>
                      {t('results.saved')}
                    </div>
                    <div style={{ fontWeight: 600, color: saved > 0 ? 'var(--text-success)' : 'var(--text-secondary)' }}>
                      {saved > 0 ? `-${savedPct}%` : '—'}
                    </div>
                  </div>
                </div>

                <div style={{
                  fontSize: 'var(--font-size-xs)',
                  color: 'var(--text-tertiary)',
                  marginBottom: 'var(--spacing-md)',
                  padding: 'var(--spacing-xs) var(--spacing-sm)',
                  background: 'var(--bg-input)',
                  borderRadius: 'var(--radius-sm)',
                }}>
                  {settingsSummary(entry.settingsSummary, t)}
                </div>

                <div style={{ display: 'flex', gap: 'var(--spacing-sm)' }}>
                  {entry.outputDir && (
                    <Button variant="secondary" size="sm" onClick={() => window.api.openPath(entry.outputDir)}>
                      📂 {t('results.openOutput')}
                    </Button>
                  )}
                  {entry.fileName && (
                    <Button variant="ghost" size="sm" onClick={() => window.api.openPath(entry.outputDir)}>
                      {t('single.showInFolder')}
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
