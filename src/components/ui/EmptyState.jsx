export default function EmptyState({ icon, title, hint, action }) {
  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 'var(--spacing-3xl)',
      gap: 'var(--spacing-md)',
      color: 'var(--text-tertiary)',
    }}>
      {icon && <div style={{ fontSize: '48px', opacity: 0.3 }}>{icon}</div>}
      <div style={{ fontSize: 'var(--font-size-lg)', fontWeight: 500, color: 'var(--text-secondary)' }}>
        {title}
      </div>
      {hint && <div style={{ fontSize: 'var(--font-size-sm)' }}>{hint}</div>}
      {action && <div style={{ marginTop: 'var(--spacing-sm)' }}>{action}</div>}
    </div>
  );
}
