import { useIDE } from '../hooks/useIDEStore';
import { esc } from '../lib/utils';

export default function ContextMenu() {
  const { state, actions } = useIDE();

  if (!state.contextMenuOpen) return null;

  const path = state.contextMenuTarget;
  const file = path ? actions.vfs.read(path) : null;
  const isReadOnly = file?.readOnly;

  const handleRename = () => {
    actions.closeContextMenu();
    if (!path) return;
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

  const handleDelete = () => {
    actions.closeContextMenu();
    if (!path) return;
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
    <div
      className="context-menu"
      style={{ left: Math.min(state.contextMenuPos.x, window.innerWidth - 170), top: Math.min(state.contextMenuPos.y, window.innerHeight - 150) }}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="context-menu-item" onClick={() => { actions.closeContextMenu(); if (path) actions.openTab(path); }}>
        <i className="codicon codicon-file"></i> Open
      </div>
      {!isReadOnly && (
        <>
          <div className="context-menu-item" onClick={handleRename}>
            <i className="codicon codicon-edit"></i> Rename
          </div>
          <div className="context-menu-divider"></div>
          <div className="context-menu-item danger" onClick={handleDelete}>
            <i className="codicon codicon-trash"></i> Delete
          </div>
        </>
      )}
    </div>
  );
}
