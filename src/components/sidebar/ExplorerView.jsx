import { useIDE } from '../../hooks/useIDEStore';
import { fileIcon, esc } from '../../lib/utils';

export default function ExplorerView() {
  const { state, actions } = useIDE();

  const handleNewFile = () => {
    actions.openModal({
      title: 'Create New File',
      desc: 'Enter file name (e.g. <code>my_program.c</code> or <code>helpers.h</code>):',
      placeholder: 'untitled.c',
      defaultValue: 'my_program.c',
      confirmText: 'Create File',
      onConfirm: (name) => {
        if (!name) return;
        if (!name.includes('.')) name += '.c';
        if (actions.vfs.exists(name)) {
          actions.openTab(name);
          return;
        }
        actions.vfs.write(name, `// ${name}\n#include <stdio.h>\n\nint main(void) {\n    printf("Hello from ${name}!\\n");\n    return 0;\n}\n`);
        actions.openTab(name);
      }
    });
  };

  const handleRename = (path) => {
    actions.openModal({
      title: 'Rename File',
      desc: `Enter new name for <code>${esc(path)}</code>:`,
      defaultValue: path,
      confirmText: 'Rename',
      onConfirm: (newName) => {
        if (!newName || newName === path) return;
        if (!newName.includes('.')) newName += '.c';
        actions.vfs.rename(path, newName);
        actions.renameTab(path, newName);
      }
    });
  };

  const handleDelete = (path) => {
    actions.openModal({
      title: 'Delete File',
      desc: `Are you sure you want to delete <code>${esc(path)}</code>?`,
      confirmText: 'Delete File',
      isDanger: true,
      onConfirm: () => {
        actions.vfs.remove(path);
        actions.closeTab(path);
      }
    });
  };

  return (
    <>
      <div className="sidebar-header">
        <span className="sidebar-title">EXPLORER</span>
        <div className="sidebar-actions">
          <button className="sidebar-action-btn" onClick={handleNewFile} title="New File (Ctrl+N)">
            <i className="codicon codicon-new-file"></i>
          </button>
          <button className="sidebar-action-btn" title="Clear Workspace" onClick={() => {
            const active = state.activeTab;
            state.fileList.forEach(p => { if (p !== active) { actions.vfs.remove(p); actions.closeTab(p); }});
          }}>
            <i className="codicon codicon-clear-all"></i>
          </button>
        </div>
      </div>

      {/* Open Editors */}
      <div className="sidebar-section">
        <div className="sidebar-section-header">
          <i className="codicon codicon-chevron-down"></i>
          <span>OPEN EDITORS</span>
        </div>
        <div className="sidebar-section-body">
          {state.openTabs.map(path => {
            const ic = fileIcon(path);
            const file = actions.vfs.read(path);
            return (
              <div
                key={path}
                className={`file-tree-item ${path === state.activeTab ? 'active' : ''}`}
                onClick={() => actions.openTab(path)}
              >
                <i className={`codicon ${ic.icon} file-icon ${ic.cls}`}></i>
                <span className="file-name">{path}</span>
                {file?.dirty && <span className="tab-dirty-dot"></span>}
              </div>
            );
          })}
        </div>
      </div>

      {/* Project Files */}
      <div className="sidebar-section">
        <div className="sidebar-section-header">
          <i className="codicon codicon-chevron-down"></i>
          <span>C-COMPILER-IDE</span>
        </div>
        <div className="sidebar-section-body file-tree">
          {state.fileList.map(path => {
            const ic = fileIcon(path);
            const file = actions.vfs.read(path);
            return (
              <div
                key={path}
                className={`file-tree-item ${path === state.activeTab ? 'active' : ''}`}
                onClick={() => actions.openTab(path)}
                onContextMenu={(e) => {
                  e.preventDefault();
                  actions.openContextMenu({ x: e.clientX, y: e.clientY }, path);
                }}
              >
                <i className={`codicon ${ic.icon} file-icon ${ic.cls}`}></i>
                <span className="file-name">{path}</span>
                {!file?.readOnly && (
                  <div className="file-actions">
                    <span className="file-action-icon" title="Rename" onClick={(e) => { e.stopPropagation(); handleRename(path); }}>
                      <i className="codicon codicon-edit"></i>
                    </span>
                    <span className="file-action-icon danger" title="Delete" onClick={(e) => { e.stopPropagation(); handleDelete(path); }}>
                      <i className="codicon codicon-trash"></i>
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}
