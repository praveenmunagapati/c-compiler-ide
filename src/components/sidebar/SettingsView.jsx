import { useIDE } from '../../hooks/useIDEStore';

export default function SettingsView() {
  const { state, actions } = useIDE();

  return (
    <>
      <div className="sidebar-header">
        <span className="sidebar-title">SETTINGS</span>
      </div>
      <div className="sidebar-view-content">
        <div className="setting-item">
          <label className="setting-label">Color Theme</label>
          <select
            className="vscode-select"
            value={state.settings.theme}
            onChange={(e) => {
              actions.setSettings({ theme: e.target.value });
              document.body.className = e.target.value;
            }}
          >
            <option value="vscode-theme-dark-modern">VS Code Dark Modern</option>
            <option value="vscode-theme-dark-plus">VS Code Dark+</option>
            <option value="vscode-theme-monokai">Monokai</option>
            <option value="vscode-theme-light-plus">VS Code Light+</option>
          </select>
        </div>

        <div className="setting-item margin-top-12">
          <label className="setting-label">Font Size (px)</label>
          <input
            type="number"
            className="vscode-input"
            value={state.settings.fontSize}
            min="10"
            max="24"
            onChange={(e) => {
              const val = parseInt(e.target.value, 10) || 14;
              actions.setSettings({ fontSize: val });
              const editor = actions.getEditor();
              if (editor) editor.updateOptions({ fontSize: val });
            }}
          />
        </div>

        <div className="setting-item margin-top-12">
          <label className="setting-label">Tab Size (Spaces)</label>
          <select
            className="vscode-select"
            value={state.settings.tabSize}
            onChange={(e) => {
              const val = parseInt(e.target.value, 10) || 4;
              actions.setSettings({ tabSize: val });
              const editor = actions.getEditor();
              if (editor) editor.updateOptions({ tabSize: val });
            }}
          >
            <option value="2">2 Spaces</option>
            <option value="4">4 Spaces</option>
            <option value="8">8 Spaces</option>
          </select>
        </div>

        <div className="setting-item margin-top-12">
          <label className="setting-checkbox-label">
            <input
              type="checkbox"
              checked={state.settings.minimap}
              onChange={(e) => {
                actions.setSettings({ minimap: e.target.checked });
                const editor = actions.getEditor();
                if (editor) editor.updateOptions({ minimap: { enabled: e.target.checked } });
              }}
            />
            <span>Enable Editor Minimap</span>
          </label>
        </div>

        <div className="setting-item margin-top-12">
          <label className="setting-checkbox-label">
            <input
              type="checkbox"
              checked={state.settings.wordWrap}
              onChange={(e) => {
                actions.setSettings({ wordWrap: e.target.checked });
                const editor = actions.getEditor();
                if (editor) editor.updateOptions({ wordWrap: e.target.checked ? 'on' : 'off' });
              }}
            />
            <span>Word Wrap Code</span>
          </label>
        </div>
      </div>
    </>
  );
}
