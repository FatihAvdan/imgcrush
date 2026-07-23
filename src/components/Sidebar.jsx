import { useI18n } from '../i18n';
import useStore from '../store';

const NAV_ITEMS = [
  { view: 'single', icon: '🖼', labelKey: 'nav.single' },
  { view: 'batch', icon: '📁', labelKey: 'nav.batch' },
  { view: 'history', icon: '🕐', labelKey: 'nav.history' },
];

export default function Sidebar() {
  const { t, lang, setLang } = useI18n();
  const view = useStore((s) => s.view);
  const setView = useStore((s) => s.setView);

  return (
    <aside style={{
      width: '210px',
      display: 'flex',
      flexDirection: 'column',
      borderRight: '1px solid var(--border)',
      background: 'var(--bg-surface)',
      flexShrink: 0,
      height: '100%',
      WebkitAppRegion: 'drag',
    }}>
      <div style={{
        padding: 'var(--spacing-xl) var(--spacing-lg) var(--spacing-lg)',
        borderBottom: '1px solid var(--border)',
      }}>
        <div style={{
          fontSize: 'var(--font-size-lg)',
          fontWeight: 700,
          letterSpacing: '-0.02em',
          color: 'var(--text-primary)',
          marginBottom: '2px',
        }}>
          imgcrush
        </div>
        <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-tertiary)' }}>
          {t('app.tagline')}
        </div>
      </div>

      <nav style={{
        flex: 1,
        padding: 'var(--spacing-sm)',
        display: 'flex',
        flexDirection: 'column',
        gap: '2px',
        WebkitAppRegion: 'no-drag',
      }}>
        {NAV_ITEMS.map((item) => {
          const active = view === item.view;
          return (
            <button
              key={item.view}
              onClick={() => setView(item.view)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--spacing-sm)',
                padding: '8px 12px',
                borderRadius: 'var(--radius-sm)',
                border: 'none',
                background: active ? 'var(--accent-muted)' : 'transparent',
                color: active ? 'var(--text-accent)' : 'var(--text-secondary)',
                cursor: 'pointer',
                fontSize: 'var(--font-size-base)',
                fontWeight: active ? 500 : 400,
                textAlign: 'left',
                width: '100%',
                transition: 'all var(--transition-fast)',
              }}
              onMouseEnter={(e) => {
                if (!active) {
                  e.currentTarget.style.background = 'var(--bg-surface-hover)';
                  e.currentTarget.style.color = 'var(--text-primary)';
                }
              }}
              onMouseLeave={(e) => {
                if (!active) {
                  e.currentTarget.style.background = 'transparent';
                  e.currentTarget.style.color = 'var(--text-secondary)';
                }
              }}
            >
              <span style={{ fontSize: '16px', width: '22px', textAlign: 'center' }}>
                {item.icon}
              </span>
              {t(item.labelKey)}
            </button>
          );
        })}
      </nav>

      <div style={{
        padding: 'var(--spacing-sm)',
        borderTop: '1px solid var(--border)',
        WebkitAppRegion: 'no-drag',
      }}>
        <button
          onClick={() => setLang(lang === 'en' ? 'tr' : 'en')}
          style={{
            width: '100%',
            padding: '8px 12px',
            borderRadius: 'var(--radius-sm)',
            border: 'none',
            background: 'transparent',
            color: 'var(--text-tertiary)',
            cursor: 'pointer',
            fontSize: 'var(--font-size-xs)',
            fontWeight: 500,
            textAlign: 'left',
            transition: 'all var(--transition-fast)',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = 'var(--bg-surface-hover)';
            e.currentTarget.style.color = 'var(--text-secondary)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = 'transparent';
            e.currentTarget.style.color = 'var(--text-tertiary)';
          }}
        >
          🌐 {t('app.langToggle')}
        </button>
      </div>
    </aside>
  );
}
