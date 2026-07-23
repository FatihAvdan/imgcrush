import { useEffect } from 'react';
import useStore from './store';
import { useI18n } from './i18n';
import SingleView from './views/SingleView';
import BatchView from './views/BatchView';
import CompareModal from './components/CompareModal';
import Toast from './components/ui/Toast';

const TABS = [
  { view: 'single', labelKey: 'tabs.single' },
  { view: 'batch', labelKey: 'tabs.batch' },
];

export default function App() {
  const { t, lang, setLang } = useI18n();
  const view = useStore((s) => s.view);
  const setView = useStore((s) => s.setView);
  const compareItemId = useStore((s) => s.compareItemId);
  const theme = useStore((s) => s.theme);
  const setTheme = useStore((s) => s.setTheme);
  const selectAll = useStore((s) => s.selectAll);
  const items = useStore((s) => s.items);
  const isMac = window.api?.platform === 'darwin';

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'a') {
        if (view === 'batch' && items.length > 0 && document.activeElement?.tagName !== 'INPUT') {
          e.preventDefault();
          selectAll();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [view, items.length, selectAll]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <header style={{
        display: 'flex',
        alignItems: 'center',
        height: '44px',
        padding: isMac ? '0 var(--spacing-lg) 0 80px' : '0 var(--spacing-lg)',
        borderBottom: '1px solid var(--border)',
        background: 'var(--bg-surface)',
        WebkitAppRegion: 'drag',
        flexShrink: 0,
        gap: 'var(--spacing-lg)',
      }}>
        <span style={{
          fontSize: 'var(--font-size-md)',
          fontWeight: 700,
          color: 'var(--text-primary)',
          letterSpacing: '-0.02em',
        }}>
          imgcrush
        </span>

        <nav style={{
          display: 'flex',
          gap: '2px',
          WebkitAppRegion: 'no-drag',
        }}>
          {TABS.map((tab) => {
            const active = view === tab.view;
            return (
              <button
                key={tab.view}
                onClick={() => setView(tab.view)}
                style={{
                  padding: '4px 16px',
                  borderRadius: 'var(--radius-sm)',
                  border: 'none',
                  background: active ? 'var(--accent-muted)' : 'transparent',
                  color: active ? 'var(--text-accent)' : 'var(--text-secondary)',
                  cursor: 'pointer',
                  fontSize: 'var(--font-size-base)',
                  fontWeight: active ? 500 : 400,
                  transition: 'all var(--transition-fast)',
                  height: '28px',
                }}
              >
                {t(tab.labelKey)}
              </button>
            );
          })}
        </nav>

        <div style={{ flex: 1 }} />

        <button
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          title={theme === 'dark' ? t('theme.light') : t('theme.dark')}
          style={{
            padding: '4px 10px',
            borderRadius: 'var(--radius-sm)',
            border: 'none',
            background: 'transparent',
            color: 'var(--text-tertiary)',
            cursor: 'pointer',
            fontSize: 'var(--font-size-xs)',
            fontWeight: 500,
            WebkitAppRegion: 'no-drag',
          }}
        >
          {theme === 'dark' ? '☀' : '☾'}
        </button>

        <button
          onClick={() => setLang(lang === 'en' ? 'tr' : 'en')}
          style={{
            padding: '4px 10px',
            borderRadius: 'var(--radius-sm)',
            border: 'none',
            background: 'transparent',
            color: 'var(--text-tertiary)',
            cursor: 'pointer',
            fontSize: 'var(--font-size-xs)',
            fontWeight: 500,
            WebkitAppRegion: 'no-drag',
          }}
        >
          {t('app.langToggle')}
        </button>
      </header>

      <div style={{ flex: 1, overflow: 'hidden', display: 'flex' }}>
        {view === 'single' && <SingleView />}
        {view === 'batch' && <BatchView />}
      </div>

      {compareItemId && <CompareModal />}
      <Toast />
    </div>
  );
}
