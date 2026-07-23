import { useState } from 'react';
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

function Tooltip({ text }) {
  return (
    <span className="tooltip-wrap" style={{ position: 'relative', display: 'inline-flex', cursor: 'help', marginLeft: '4px' }}>
      <span style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: '14px',
        height: '14px',
        borderRadius: '50%',
        background: 'var(--border)',
        color: 'var(--text-tertiary)',
        fontSize: '9px',
        fontWeight: 700,
        lineHeight: 1,
      }}>?</span>
      <span style={{
        display: 'none',
        position: 'absolute',
        bottom: 'calc(100% + 6px)',
        left: '50%',
        transform: 'translateX(-50%)',
        background: 'var(--bg-tooltip)',
        color: 'var(--text-primary)',
        padding: '6px 10px',
        borderRadius: 'var(--radius-sm)',
        fontSize: 'var(--font-size-xs)',
        whiteSpace: 'nowrap',
        zIndex: 100,
        boxShadow: 'var(--shadow-md)',
        pointerEvents: 'none',
        fontWeight: 400,
      }}
        className="tooltip-text"
      >{text}</span>
    </span>
  );
}

export default function SettingsPanel() {
  const { t } = useI18n();
  const settings = useStore((s) => s.settings);
  const setSetting = useStore((s) => s.setSetting);
  const setPreset = useStore((s) => s.setPreset);
  const view = useStore((s) => s.view);
  const savedPresets = useStore((s) => s.savedPresets);
  const savePreset = useStore((s) => s.savePreset);
  const loadPreset = useStore((s) => s.loadPreset);
  const deletePreset = useStore((s) => s.deletePreset);
  const [saveName, setSaveName] = useState('');
  const [showSave, setShowSave] = useState(false);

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

  const presetButtonStyle = (active) => ({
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
    width: '100%',
  });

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
                style={presetButtonStyle(active)}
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

          {savedPresets.length > 0 && (
            <div style={{
              fontSize: 'var(--font-size-xs)',
              color: 'var(--text-tertiary)',
              fontWeight: 600,
              padding: '10px 10px 4px',
              letterSpacing: '0.03em',
            }}>
              {t('preset.saved')}
            </div>
          )}

          {savedPresets.map((preset) => {
            const active = settings.presetId === preset.name;
            return (
              <div key={preset.name} style={{ position: 'relative', display: 'flex' }}>
                <button
                  onClick={() => loadPreset(preset.name)}
                  style={{ ...presetButtonStyle(active), flex: 1, paddingRight: '36px' }}
                >
                  <span style={{ fontSize: '16px', width: '22px', textAlign: 'center' }}>💾</span>
                  <div style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    <div style={{ fontSize: 'var(--font-size-base)', fontWeight: 500 }}>
                      {preset.name}
                    </div>
                  </div>
                </button>
                <button
                  onClick={(e) => { e.stopPropagation(); deletePreset(preset.name); }}
                  style={{
                    position: 'absolute',
                    right: '8px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    color: 'var(--text-tertiary)',
                    cursor: 'pointer',
                    fontSize: '12px',
                    padding: '2px 6px',
                    borderRadius: '4px',
                  }}
                  title={t('preset.delete')}
                  onMouseEnter={(e) => { e.currentTarget.style.color = 'var(--text-error)'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.color = 'var(--text-tertiary)'; }}
                >✕</button>
              </div>
            );
          })}
        </div>

        {showSave ? (
          <div style={{ display: 'flex', gap: 'var(--spacing-xs)', marginTop: 'var(--spacing-sm)' }}>
            <input
              type="text"
              value={saveName}
              onChange={(e) => setSaveName(e.target.value)}
              placeholder={t('preset.namePlaceholder')}
              style={{ ...inputStyle, flex: 1, height: '30px', fontSize: 'var(--font-size-sm)' }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && saveName.trim()) {
                  savePreset(saveName.trim());
                  setSaveName('');
                  setShowSave(false);
                }
                if (e.key === 'Escape') { setShowSave(false); setSaveName(''); }
              }}
            />
            <button
              onClick={() => { if (saveName.trim()) { savePreset(saveName.trim()); setSaveName(''); setShowSave(false); } }}
              disabled={!saveName.trim()}
              style={{
                padding: '4px 12px',
                height: '30px',
                borderRadius: 'var(--radius-sm)',
                border: 'none',
                background: 'var(--accent)',
                color: '#fff',
                cursor: saveName.trim() ? 'pointer' : 'not-allowed',
                opacity: saveName.trim() ? 1 : 0.4,
                fontSize: 'var(--font-size-sm)',
                fontWeight: 500,
              }}
            >{t('preset.save')}</button>
          </div>
        ) : (
          <button
            onClick={() => setShowSave(true)}
            style={{
              width: '100%',
              padding: '6px 10px',
              marginTop: 'var(--spacing-sm)',
              border: '1px dashed var(--border)',
              borderRadius: 'var(--radius-sm)',
              background: 'transparent',
              color: 'var(--text-tertiary)',
              cursor: 'pointer',
              fontSize: 'var(--font-size-sm)',
              transition: 'all var(--transition-fast)',
            }}
            onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'var(--accent)'; e.currentTarget.style.color = 'var(--text-accent)'; }}
            onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.color = 'var(--text-tertiary)'; }}
          >+ {t('preset.saveCurrent')}</button>
        )}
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
                <span>{t('settings.minQuality')} <Tooltip text={t('settings.minQualityTip')} /></span>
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
                <Tooltip text={t('settings.compressionTip')} />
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
              <Tooltip text={t('settings.losslessTip')} />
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
            <Tooltip text={t('settings.recursiveTip')} />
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
