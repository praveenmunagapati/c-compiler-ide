import { useIDE } from '../../hooks/useIDEStore';
import { esc } from '../../lib/utils';

export default function DebugView() {
  const { state, actions } = useIDE();

  return (
    <>
      <div className="sidebar-header">
        <span className="sidebar-title">RUN AND DEBUG</span>
      </div>
      <div className="sidebar-view-content">
        <div className="debug-start-wrapper">
          <button className="vscode-btn vscode-btn-primary full-width">
            <i className="codicon codicon-debug-alt"></i> Start Debugging (F5)
          </button>
        </div>

        {/* Variables */}
        <div className="sidebar-section margin-top-12">
          <div className="sidebar-section-header">
            <i className="codicon codicon-chevron-down"></i>
            <span>VARIABLES</span>
          </div>
          <div className="sidebar-section-body">
            <div className="dim font-11 padding-6">Start debugging or set breakpoints to inspect variables.</div>
          </div>
        </div>

        {/* Call Stack */}
        <div className="sidebar-section margin-top-12">
          <div className="sidebar-section-header">
            <i className="codicon codicon-chevron-down"></i>
            <span>CALL STACK</span>
          </div>
          <div className="sidebar-section-body">
            <div className="debug-stack-item">
              <i className="codicon codicon-symbol-method"></i> main() — main.c:4
            </div>
          </div>
        </div>

        {/* Breakpoints */}
        <div className="sidebar-section margin-top-12">
          <div className="sidebar-section-header">
            <i className="codicon codicon-chevron-down"></i>
            <span>BREAKPOINTS</span>
          </div>
          <div className="sidebar-section-body">
            {state.breakpoints.length === 0 ? (
              <div className="dim font-11 padding-6">No breakpoints set. Click the editor gutter to set breakpoints.</div>
            ) : (
              state.breakpoints.map(line => (
                <div key={line} className="file-tree-item" onClick={() => {
                  const editor = actions.getEditor();
                  if (editor) editor.revealLineInCenter(line);
                }}>
                  <i className="codicon codicon-debug-breakpoint problem-icon-err"></i>
                  <span className="file-name">{state.activeTab || 'main.c'}:{line}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </>
  );
}
