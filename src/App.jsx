import useStore from './store';
import Sidebar from './components/Sidebar';
import SingleView from './views/SingleView';
import BatchView from './views/BatchView';
import HistoryView from './views/HistoryView';
import CompareModal from './components/CompareModal';
import Toast from './components/ui/Toast';

export default function App() {
  const view = useStore((s) => s.view);
  const compareItemId = useStore((s) => s.compareItemId);

  return (
    <div style={{ display: 'flex', height: '100%' }}>
      <Sidebar />
      <main style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        <div style={{
          height: '44px',
          WebkitAppRegion: 'drag',
          flexShrink: 0,
        }} />
        {view === 'single' && <SingleView />}
        {view === 'batch' && <BatchView />}
        {view === 'history' && <HistoryView />}
      </main>
      {compareItemId && <CompareModal />}
      <Toast />
    </div>
  );
}
