export default function Spinner({ size = 16, color = 'var(--text-secondary)' }) {
  return (
    <div style={{
      width: size,
      height: size,
      border: '2px solid var(--border)',
      borderTopColor: color,
      borderRadius: '50%',
      animation: 'spin 0.6s linear infinite',
    }} />
  );
}
