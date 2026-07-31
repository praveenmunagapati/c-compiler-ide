import { useIDE } from '../hooks/useIDEStore';
import ExplorerView from './sidebar/ExplorerView';
import SearchView from './sidebar/SearchView';
import DebugView from './sidebar/DebugView';
import SettingsView from './sidebar/SettingsView';

export default function Sidebar() {
  const { state } = useIDE();

  return (
    <aside className={`sidebar ${state.sidebarCollapsed ? 'collapsed' : ''}`}>
      <div className={`sidebar-view ${state.sidebarView === 'explorer' ? 'active' : ''}`}>
        <ExplorerView />
      </div>
      <div className={`sidebar-view ${state.sidebarView === 'search' ? 'active' : ''}`}>
        <SearchView />
      </div>
      <div className={`sidebar-view ${state.sidebarView === 'debug' ? 'active' : ''}`}>
        <DebugView />
      </div>
      <div className={`sidebar-view ${state.sidebarView === 'settings' ? 'active' : ''}`}>
        <SettingsView />
      </div>
    </aside>
  );
}
