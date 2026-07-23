import { useI18n } from '../i18n';
import useStore from '../store';
import Button from './ui/Button';

export default function Header() {
  const { t, lang, setLang } = useI18n();
  const screen = useStore((s) => s.screen);
  const items = useStore((s) => s.items);
  const clearItems = useStore((s) => s.clearItems);

  return (
    <header style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '0 var(--spacing-xl)',
      height: '44px',
      borderBottom: '1px solid var(--border)',
      background: 'var(--bg)',
      WebkitAppRegion: 'drag',
      flexShrink: 0,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-md)' }}>
        <span style={{
          fontSize: 'var(--font-size-lg)',
          fontWeight: 700,
          letterSpacing: '-0.02em',
          color: 'var(--text-primary)',
        }}>
          imgcrush
        </span>
        <span style={{
          fontSize: 'var(--font-size-xs)',
          color: 'var(--text-tertiary)',
          marginTop: '1px',
        }}>
          {t('app.tagline')}
        </span>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-sm)', WebkitAppRegion: 'no-drag' }}>
        {screen !== 'dashboard' && (
          <Button variant="ghost" size="sm" onClick={clearItems}>
            New Session
          </Button>
        )}
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setLang(lang === 'en' ? 'tr' : 'en')}
        >
          {t('app.langToggle')}
        </Button>
      </div>
    </header>
  );
}
