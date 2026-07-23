import { useI18n } from '../i18n';
import useStore from '../store';
import Toggle from './ui/Toggle';
import Select from './ui/Select';

const PRESETS = [
  { id: 'max-quality', labelKey: 'preset.maxQuality', descKey: 'preset.maxQualityDesc', icon: '✦' },
  { id: 'balanced', labelKey: 'preset.balanced', descKey: 'preset.balancedDesc', icon: '⚖' },
  { id: 'small-file', labelKey: 'preset.smallFile', descKey: 'preset.smallFileDesc', icon: '⚡' },
  { id: 'web-optimized', labelKey: 'preset.webOptimized', descKey: 'preset.webOptimizedDesc', icon: '🌐' },
  { id: 'custom', labelKey: 'preset.custom', descKey: null, icon: '⚙' },
];

const FORMAT_OPTIONS = [
  { value: 'auto', label: 'Auto' },
  { value: 'jpg', label: 'JPEG' },
  { value: 'png', label: 'PNG' },
  { value: 'webp', label: 'WebP' },
  { value: 'avif', label: 'AVIF' },
];

const RESIZE_MODE_OPTIONS = [
  { value: 'original', labelKey: 'settings.resizeMode.original' },
  { value: 'fit', labelKey: 'settings.resizeMode.fit' },
  { value: 'percent', labelKey: 'settings.resizeMode.percent' },
];

function applyPreset(presetId, setPreset) {
  switch (presetId) {
    case 'max-quality':
      setPreset({
        presetId, mode: 'quality', quality: 95, format: 'auto',
        maxWidth: null, maxHeight: null, maxSizeKB: null,
        compressionLevel: null, resizeMode: 'original', lossless: false,
      });
      break;
    case 'balanced':
      setPreset({
        presetId, mode: 'quality', quality: 82, format: 'auto',
        maxWidth: 2560, maxHeight: 2560, maxSizeKB: null,
        compressionLevel: null, resizeMode: 'fit', lossless: false,
      });
      break;
    case 'small-file':
      setPreset({
        presetId, mode: 'targetSize', maxSizeKB: 100, minQuality: 10, format: 'auto',
        maxWidth: null, maxHeight: null, compressionLevel: null,
        resizeMode: 'original', lossless: false,
      });
      break;
    case 'web-optimized':
      setPreset({
        presetId, mode: 'quality', quality: 80, format: 'webp',
        maxWidth: 1920, maxHeight: 1920, maxSizeKB: null,
        compressionLevel: null, resizeMode: 'fit', lossless: false,
      });
      break;
    default:
      break;
  }
}

function Section({ title, children }) {
  return (
    <div style={{ marginBottom: 'var(--spacing-xl)' }}>
      <div style={{
        fontSize: 'var(--font-size-xs)',
        fontWeight: 600,
        letterSpacing: '0.05em',
        textTransform: 'uppercase',
        color: 'var(--text-tertiary)',
        marginBottom: 'var(--spacing-md)',
        paddingBottom: 'var(--spacing-xs)',
        borderBottom: '1px solid var(--border)',
      }}>
        {title}
      </div>
      {children}
    </div>
  );
}

export default function SettingsPanel() {
  const { t } = useI18n();
  const settings = useStore((s) => s.settings);
  const setSetting = useStore((s) => s.setSetting);
  const setPreset = useStore((s) => s.setPreset);
  const view = useStore((s) => s.view);

  const showResizeDims = settings.resizeMode === 'fit';
  const showPercent = settings.resizeMode === 'percent';
  const showLossless = settings.lossless;

  const inputStyle = {
    width: '100%',
    background: 'var(--bg-input)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius-sm)',
    padding: '6px 10px',
    color: 'var(--text-primary)',
    fontSize: 'var(--font-size-base)',
    height: '34px',
    outline: 'none',
  };

  return (
    <div style={{ padding: 'var(--spacing-xl)' }}>
      <Section title={t('settings.presets')}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
          {PRESETS.map((preset) => {
            const active = settings.presetId === preset.id;
            return (
              <button
                key={preset.id}
                onClick={() => applyPreset(preset.id, setPreset)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 'var(--spacing-sm)',
                  padding: '8px 10px',
                  borderRadius: 'var(--radius-sm)',
                  border: active ? '1px solid var(--accent)' : '1px solid transparent',
                  background: active ? 'var(--accent-muted)' : 'transparent',
                  color: 'var(--text-primary)',
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'all var(--transition-fast)',
                }}
              >
                <span style={{ fontSize: '16px', width: '22px', textAlign: 'center' }}>{preset.icon}</span>
                <div>
                  <div style={{ fontSize: 'var(--font-size-base)', fontWeight: 500 }}>
                    {t(preset.labelKey)}
                  </div>
                  {preset.descKey && (
                    <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-tertiary)' }}>
                      {t(preset.descKey)}
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </Section>

      <Section title={t('settings.sizeSection')}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-md)' }}>
          <div>
            <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)', marginBottom: 'var(--spacing-xs)' }}>
              {t('settings.resizeMode')}
            </div>
            <Select
              value={settings.resizeMode || 'original'}
              options={RESIZE_MODE_OPTIONS.map((o) => ({
                value: o.value,
                label: t(o.labelKey),
              }))}
              onChange={(v) => setSetting('resizeMode', v)}
            />
          </div>

          {showResizeDims && (
            <div style={{ display: 'flex', gap: 'var(--spacing-sm)' }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)', marginBottom: 'var(--spacing-xs)' }}>
                  {t('settings.maxWidth')}
                </div>
                <input
                  type="number"
                  value={settings.maxWidth || ''}
                  onChange={(e) => setSetting('maxWidth', e.target.value ? parseInt(e.target.value, 10) : null)}
                  placeholder={t('settings.unlimited')}
                  min="1"
                  style={inputStyle}
                />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)', marginBottom: 'var(--spacing-xs)' }}>
                  {t('settings.maxHeight')}
                </div>
                <input
                  type="number"
                  value={settings.maxHeight || ''}
                  onChange={(e) => setSetting('maxHeight', e.target.value ? parseInt(e.target.value, 10) : null)}
                  placeholder={t('settings.unlimited')}
                  min="1"
                  style={inputStyle}
                />
              </div>
            </div>
          )}

          {showPercent && (
            <div>
              <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)', marginBottom: 'var(--spacing-xs)' }}>
                {t('settings.resizePercent')}: {settings.resizePercent || 50}%
              </div>
              <input
                type="range"
                value={settings.resizePercent || 50}
                onChange={(e) => setSetting('resizePercent', parseInt(e.target.value, 10))}
                min="10"
                max="100"
                style={{ width: '100%', accentColor: 'var(--accent)' }}
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--font-size-xs)', color: 'var(--text-tertiary)' }}>
                <span>10%</span>
                <span>100%</span>
              </div>
            </div>
          )}

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)' }}>
              {t('settings.preserveAspect')}
            </span>
            <Toggle
              checked={settings.preserveAspect !== false}
              onChange={(v) => setSetting('preserveAspect', v)}
            />
          </div>
        </div>
      </Section>

      <Section title={t('settings.formatSection')}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-md)' }}>
          <div>
            <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)', marginBottom: 'var(--spacing-xs)' }}>
              {t('settings.format')}
            </div>
            <Select
              value={settings.format}
              options={FORMAT_OPTIONS}
              onChange={(v) => setSetting('format', v)}
            />
          </div>

          {!showLossless && settings.maxSizeKB ? (
            <div>
              <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)', marginBottom: 'var(--spacing-xs)' }}>
                {t('settings.targetSize')}
              </div>
              <input
                type="number"
                value={settings.maxSizeKB || ''}
                onChange={(e) => setSetting('maxSizeKB', e.target.value ? parseInt(e.target.value, 10) : 100)}
                min="1"
                style={inputStyle}
              />
              <div style={{
                marginTop: 'var(--spacing-sm)',
                fontSize: 'var(--font-size-xs)',
                color: 'var(--text-tertiary)',
                display: 'flex',
                justifyContent: 'space-between',
              }}>
                <span>{t('settings.minQuality')}</span>
                <span>{settings.minQuality}</span>
              </div>
              <input
                type="range"
                value={settings.minQuality}
                onChange={(e) => setSetting('minQuality', parseInt(e.target.value, 10))}
                min="5"
                max="90"
                style={{ width: '100%', accentColor: 'var(--accent)' }}
              />
            </div>
          ) : (
            <div>
              <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)', marginBottom: 'var(--spacing-xs)' }}>
                {showLossless ? t('settings.lossless') : `${t('settings.quality')}: ${settings.quality}%`}
              </div>
              {!showLossless && (
                <>
                  <input
                    type="range"
                    value={settings.quality}
                    onChange={(e) => setSetting('quality', parseInt(e.target.value, 10))}
                    min="1"
                    max="100"
                    style={{ width: '100%', accentColor: 'var(--accent)' }}
                  />
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--font-size-xs)', color: 'var(--text-tertiary)' }}>
                    <span>1</span>
                    <span>100</span>
                  </div>
                </>
              )}
            </div>
          )}

          {!showLossless && (
            <div>
              <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)', marginBottom: 'var(--spacing-xs)' }}>
                {t('settings.compression')}: {settings.compressionLevel || 'auto'}
              </div>
              <input
                type="range"
                value={settings.compressionLevel || 6}
                onChange={(e) => setSetting('compressionLevel', parseInt(e.target.value, 10))}
                min="1"
                max="10"
                style={{ width: '100%', accentColor: 'var(--accent)' }}
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--font-size-xs)', color: 'var(--text-tertiary)' }}>
                <span>Fast</span>
                <span>Max</span>
              </div>
            </div>
          )}

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)' }}>
              {t('settings.lossless')}
            </span>
            <Toggle
              checked={settings.lossless}
              onChange={(v) => setSetting('lossless', v)}
            />
          </div>
        </div>
      </Section>

      <Section title={t('settings.namingSection')}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-md)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)' }}>
              {t('settings.overwrite')}
            </span>
            <Toggle
              checked={settings.overwrite}
              onChange={(v) => setSetting('overwrite', v)}
            />
          </div>

          {!settings.overwrite && (
            <>
              <div>
                <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)', marginBottom: 'var(--spacing-xs)' }}>
                  {t('settings.namingSuffix')}
                </div>
                <input
                  type="text"
                  value={settings.namingSuffix || ''}
                  onChange={(e) => setSetting('namingSuffix', e.target.value)}
                  placeholder="-min"
                  style={inputStyle}
                />
              </div>

              <div>
                <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)', marginBottom: 'var(--spacing-xs)' }}>
                  {t('settings.namingPrefix')}
                </div>
                <input
                  type="text"
                  value={settings.namingPrefix || ''}
                  onChange={(e) => setSetting('namingPrefix', e.target.value)}
                  placeholder="opt-"
                  style={inputStyle}
                />
              </div>
            </>
          )}
        </div>
      </Section>

      {view === 'batch' && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 'var(--spacing-md)', borderTop: '1px solid var(--border)' }}>
          <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)' }}>
            {t('settings.recursive')}
          </span>
          <Toggle
            checked={settings.recursive}
            onChange={(v) => setSetting('recursive', v)}
          />
        </div>
      )}
    </div>
  );
}
