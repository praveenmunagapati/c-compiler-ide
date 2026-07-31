import { useIDE } from '../hooks/useIDEStore';
import { PRESETS } from '../lib/presets';

export default function Titlebar({ onRun, onBuild }) {
  const { state, actions } = useIDE();

  const handlePresetChange = (e) => {
    const p = PRESETS[e.target.value];
    if (p) {
      actions.vfs.write('main.c', p[1], { language: 'c' });
      // Update model if exists
      const models = actions.getModels();
      if (models['main.c']) {
        models['main.c'].setValue(p[1]);
      }
      actions.openTab('main.c');
    }
  };

  return (
    <header className="titlebar">
      <div className="titlebar-left">
        <div className="app-icon" title="C Compiler IDE">
          <i className="codicon codicon-vscode"></i>
        </div>
        <nav className="menubar hide-mobile">
          <div className="menu-item">File</div>
          <div className="menu-item">Edit</div>
          <div className="menu-item">View</div>
          <div className="menu-item">Run</div>
          <div className="menu-item">Terminal</div>
        </nav>
      </div>

      <div className="titlebar-center">
        <button
          className="command-palette-trigger"
          onClick={() => actions.openPalette('files')}
          title="Search commands or files (Ctrl+P / Ctrl+Shift+P)"
        >
          <i className="codicon codicon-search"></i>
          <span>c-compiler-ide — Quick Open (Ctrl+P)</span>
          <kbd>Ctrl+P</kbd>
        </button>
      </div>

      <div className="titlebar-right">
        <div className="preset-wrapper hide-mobile">
          <i className="codicon codicon-library"></i>
          <select
            className="titlebar-select"
            onChange={handlePresetChange}
            aria-label="Code preset"
            title="Select Sample Program"
          >
            {Object.entries(PRESETS).map(([key, [label]]) => (
              <option key={key} value={key}>{label}</option>
            ))}
          </select>
        </div>

        <button className="titlebar-btn titlebar-btn-build" onClick={onBuild} title="Build C Code to AST & WASM">
          <i className="codicon codicon-tools"></i>
          <span>Build</span>
        </button>

        <button className="titlebar-btn titlebar-btn-run" onClick={onRun} title="Build & Run (Ctrl+Enter)">
          <i className="codicon codicon-play"></i>
          <span>Run</span>
        </button>

        <button className="titlebar-btn titlebar-btn-debug" title="Start Debugging (F5)">
          <i className="codicon codicon-debug-alt"></i>
          <span>Debug</span>
        </button>

        <button className="titlebar-icon-btn" onClick={() => actions.switchSidebarView(state.sidebarView)} title="Toggle Primary Side Bar (Ctrl+B)">
          <i className="codicon codicon-sidebar-left"></i>
        </button>

        <button className="titlebar-icon-btn" onClick={() => actions.togglePanel()} title="Toggle Panel (Ctrl+`)">
          <i className="codicon codicon-layout-panel"></i>
        </button>
      </div>
    </header>
  );
}
