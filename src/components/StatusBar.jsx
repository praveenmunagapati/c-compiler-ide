import { useEffect, useState } from 'react';
import { useIDE } from '../hooks/useIDEStore';

export default function StatusBar() {
  const { state, actions } = useIDE();
  const [cursorPos, setCursorPos] = useState({ line: 1, col: 1 });

  useEffect(() => {
    const interval = setInterval(() => {
      const editor = actions.getEditor();
      if (editor) {
        const pos = editor.getPosition();
        if (pos) setCursorPos({ line: pos.lineNumber, col: pos.column });
      }
    }, 300);
    return () => clearInterval(interval);
  }, [actions]);

  const activeFile = state.activeTab ? actions.vfs.read(state.activeTab) : null;
  const lang = (activeFile?.language || 'plaintext').toUpperCase();

  return (
    <footer className="status-bar">
      <div className="status-left">
        <span className="status-remote-badge" title="WebAssembly Isolated Runtime">
          <i className="codicon codicon-remote"></i> C11 WASM
        </span>
        <span className="status-item status-problems-btn" title="Click to view Problems" onClick={() => actions.switchPanelTab('problems')}>
          <i className="codicon codicon-error"></i> {state.errors?.length || 0}
          <i className="codicon codicon-warning" style={{ marginLeft: 4 }}></i> {state.warnings?.length || 0}
        </span>
        <span className={`status-item ${state.buildStatus.type === 'success' ? 'status-badge-ok' : state.buildStatus.type === 'error' ? 'status-badge-err' : ''}`}>
          <i className={`codicon ${state.buildStatus.type === 'success' ? 'codicon-check' : state.buildStatus.type === 'error' ? 'codicon-error' : 'codicon-loading'}`}></i>
          {' '}{state.buildStatus.text}
        </span>
      </div>
      <div className="status-right">
        <span className="status-item">Ln {cursorPos.line}, Col {cursorPos.col}</span>
        <span className="status-item hide-mobile">Spaces: {state.settings.tabSize}</span>
        <span className="status-item hide-mobile">UTF-8</span>
        <span className="status-item hide-mobile">LF</span>
        <span className="status-item">
          <i className="codicon codicon-code"></i> {lang}
        </span>
        <span className="status-item" title="Notifications"><i className="codicon codicon-bell"></i></span>
      </div>
    </footer>
  );
}
