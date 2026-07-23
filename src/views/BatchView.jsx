import useStore from '../store';
import Queue from '../components/Queue';
import Processing from '../components/Processing';
import Results from '../components/Results';

export default function BatchView() {
  const screen = useStore((s) => s.screen);

  if (screen === 'processing') {
    return (
      <div style={{ flex: 1, overflow: 'hidden' }}>
        <Processing />
      </div>
    );
  }

  if (screen === 'results') {
    return (
      <div style={{ flex: 1, overflow: 'hidden' }}>
        <Results />
      </div>
    );
  }

  return <Queue />;
}
