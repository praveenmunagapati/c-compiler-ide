import { useIDE } from '../hooks/useIDEStore';

const topItems = [
  { id: 'explorer', icon: 'codicon-files', title: 'Explorer (Ctrl+Shift+E)' },
  { id: 'debug', icon: 'codicon-debug-alt', title: 'Run and Debug (Ctrl+Shift+D)' },
  { id: 'search', icon: 'codicon-search', title: 'Search (Ctrl+Shift+F)' },
];

const bottomItems = [
  { id: 'settings', icon: 'codicon-settings-gear', title: 'Manage Settings' },
];

export default function ActivityBar() {
  const { state, actions } = useIDE();

  return (
    <aside className="activity-bar">
      <div className="activity-top">
        {topItems.map(item => (
          <button
            key={item.id}
            className={`activity-item ${state.sidebarView === item.id && !state.sidebarCollapsed ? 'active' : ''}`}
            onClick={() => actions.switchSidebarView(item.id)}
            title={item.title}
          >
            <i className={`codicon ${item.icon}`}></i>
            <span className="active-indicator"></span>
          </button>
        ))}
      </div>
      <div className="activity-bottom">
        {bottomItems.map(item => (
          <button
            key={item.id}
            className={`activity-item ${state.sidebarView === item.id && !state.sidebarCollapsed ? 'active' : ''}`}
            onClick={() => actions.switchSidebarView(item.id)}
            title={item.title}
          >
            <i className={`codicon ${item.icon}`}></i>
            <span className="active-indicator"></span>
          </button>
        ))}
      </div>
    </aside>
  );
}
