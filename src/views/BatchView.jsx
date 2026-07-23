import { useI18n } from '../i18n';
import useStore from '../store';
import DropZone from '../components/DropZone';
import Queue from '../components/Queue';
import Processing from '../components/Processing';
import Results from '../components/Results';

export default function BatchView() {
  const { t } = useI18n();
  const screen = useStore((s) => s.screen);
  const items = useStore((s) => s.items);
  const progress = useStore((s) => s.progress);
  const addHistoryEntry = useStore((s) => s.addHistoryEntry);
  const settings = useStore((s) => s.settings);
  const outputDir = useStore((s) => s.outputDir);

  if (screen === 'dashboard') {
    return <DropZone />;
  }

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

  return (
    <div style={{ flex: 1, overflow: 'hidden' }}>
      <Queue />
    </div>
  );
}
