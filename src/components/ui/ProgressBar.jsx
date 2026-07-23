export default function ProgressBar({ value, max = 100, height = 4, color = 'var(--accent)' }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;

  return (
    <div style={{
      width: '100%',
      height,
      background: 'var(--bg-input)',
      borderRadius: 'var(--radius-full)',
      overflow: 'hidden',
    }}>
      <div style={{
        width: `${pct}%`,
        height: '100%',
        background: color,
        borderRadius: 'var(--radius-full)',
        transition: 'width 300ms ease',
      }} />
    </div>
  );
}
