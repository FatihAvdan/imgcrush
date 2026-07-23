import { useEffect } from 'react';
import useStore from '../../store';

export default function Toast() {
  const toasts = useStore((s) => s.toasts);
  const removeToast = useStore((s) => s.removeToast);

  useEffect(() => {
    if (toasts.length === 0) return;
    const timers = toasts.map((t) =>
      setTimeout(() => removeToast(t.id), 3500)
    );
    return () => timers.forEach(clearTimeout);
  }, [toasts, removeToast]);

  if (toasts.length === 0) return null;

  return (
    <div style={{
      position: 'fixed',
      bottom: '24px',
      left: '50%',
      transform: 'translateX(-50%)',
      display: 'flex',
      flexDirection: 'column',
      gap: '8px',
      zIndex: 10000,
      pointerEvents: 'none',
    }}>
      {toasts.map((t) => (
        <div
          key={t.id}
          style={{
            background: t.variant === 'error' ? 'var(--error-muted)' :
                         t.variant === 'success' ? 'var(--success-muted)' :
                         'var(--bg-tooltip)',
            color: 'var(--text-primary)',
            padding: '10px 20px',
            borderRadius: 'var(--radius-lg)',
            fontSize: 'var(--font-size-base)',
            boxShadow: 'var(--shadow-md)',
            animation: 'toastIn 250ms ease',
            pointerEvents: 'auto',
            maxWidth: '400px',
            display: 'flex',
            alignItems: 'center',
            gap: 'var(--spacing-md)',
          }}
        >
          <span>{t.message}</span>
          {t.action && (
            <button
              onClick={t.action.onClick}
              style={{
                background: 'rgba(255,255,255,0.12)',
                border: 'none',
                borderRadius: 'var(--radius-sm)',
                padding: '3px 8px',
                fontSize: 'var(--font-size-sm)',
                fontWeight: 500,
                color: 'var(--text-primary)',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              {t.action.label}
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
