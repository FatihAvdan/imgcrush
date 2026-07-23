export default function Toggle({ checked, onChange, disabled }) {
  return (
    <div
      onClick={() => !disabled && onChange?.(!checked)}
      style={{
        width: '38px',
        height: '22px',
        borderRadius: 'var(--radius-full)',
        background: checked ? 'var(--accent)' : 'var(--border)',
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.4 : 1,
        position: 'relative',
        transition: 'background var(--transition-fast)',
        flexShrink: 0,
      }}
    >
      <div style={{
        width: '18px',
        height: '18px',
        borderRadius: '50%',
        background: '#fff',
        position: 'absolute',
        top: '2px',
        left: checked ? '18px' : '2px',
        transition: 'left var(--transition-fast)',
        boxShadow: '0 1px 3px rgba(0,0,0,0.3)',
      }} />
    </div>
  );
}
