export default function Button({ children, variant = 'primary', size = 'md', onClick, disabled, style, ...props }) {
  const base = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '6px',
    border: 'none',
    borderRadius: 'var(--radius-md)',
    cursor: disabled ? 'not-allowed' : 'pointer',
    opacity: disabled ? 0.4 : 1,
    transition: 'all var(--transition-fast)',
    fontWeight: 500,
    whiteSpace: 'nowrap',
  };

  const sizes = {
    sm: { padding: '4px 10px', fontSize: 'var(--font-size-sm)', height: '28px' },
    md: { padding: '6px 16px', fontSize: 'var(--font-size-base)', height: '34px' },
    lg: { padding: '10px 24px', fontSize: 'var(--font-size-md)', height: '42px' },
  };

  const variants = {
    primary: {
      background: 'var(--accent)',
      color: '#fff',
    },
    secondary: {
      background: 'var(--bg-surface)',
      color: 'var(--text-primary)',
      border: '1px solid var(--border)',
    },
    ghost: {
      background: 'transparent',
      color: 'var(--text-secondary)',
    },
    danger: {
      background: 'var(--error-muted)',
      color: 'var(--text-error)',
    },
  };

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      style={{ ...base, ...sizes[size], ...variants[variant], ...style }}
      {...props}
    >
      {children}
    </button>
  );
}
