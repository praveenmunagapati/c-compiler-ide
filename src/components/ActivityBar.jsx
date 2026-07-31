import { useIDE } from '../hooks/useIDEStore';

const topItems = [
  { id: 'explorer', icon: 'codicon-files', label: 'Explorer', title: 'Explorer (Ctrl+Shift+E)' },
  { id: 'debug', icon: 'codicon-debug-alt', label: 'Debug', title: 'Run and Debug (Ctrl+Shift+D)' },
  { id: 'search', icon: 'codicon-search', label: 'Search', title: 'Search (Ctrl+Shift+F)' },
];

const bottomItems = [
  { id: 'settings', icon: 'codicon-settings-gear', label: 'Settings', title: 'Manage Settings' },
];

export default function ActivityBar() {
  const { state, actions } = useIDE();

  return (
    <aside className="activity-bar">
      <div className="activity-top">
        {topItems.map(item => {
          const isActive = state.sidebarView === item.id && !state.sidebarCollapsed;
          return (
            <button
              key={item.id}
              className={`activity-item ${isActive ? 'active' : ''}`}
              onClick={() => actions.switchSidebarView(item.id)}
              title={item.title}
            >
              <div className="active-indicator">
                <i className={`codicon ${item.icon}`}></i>
              </div>
              <span className="activity-label">{item.label}</span>
            </button>
          );
        })}
      </div>
      <div className="activity-bottom">
        {bottomItems.map(item => {
          const isActive = state.sidebarView === item.id && !state.sidebarCollapsed;
          return (
            <button
              key={item.id}
              className={`activity-item ${isActive ? 'active' : ''}`}
              onClick={() => actions.switchSidebarView(item.id)}
              title={item.title}
            >
              <div className="active-indicator">
                <i className={`codicon ${item.icon}`}></i>
              </div>
              <span className="activity-label">{item.label}</span>
            </button>
          );
        })}
      </div>
    </aside>
  );
}
