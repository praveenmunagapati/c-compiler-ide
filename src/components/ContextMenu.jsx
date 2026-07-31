import { useIDE } from '../hooks/useIDEStore';
import { esc } from '../lib/utils';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Divider from '@mui/material/Divider';
import InsertDriveFileIcon from '@mui/icons-material/InsertDriveFile';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';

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
    <Menu
      open={state.contextMenuOpen}
      onClose={() => actions.closeContextMenu()}
      anchorReference="anchorPosition"
      anchorPosition={{ top: state.contextMenuPos.y, left: state.contextMenuPos.x }}
      PaperProps={{
        sx: {
          borderRadius: 3,
          bgcolor: 'surface.containerHigh',
          border: 1,
          borderColor: 'divider',
          minWidth: 160,
        },
      }}
    >
      <MenuItem onClick={() => { actions.closeContextMenu(); if (path) actions.openTab(path); }}>
        <ListItemIcon><InsertDriveFileIcon fontSize="small" /></ListItemIcon>
        <ListItemText primary="Open" primaryTypographyProps={{ fontSize: 13 }} />
      </MenuItem>

      {!isReadOnly && [
        <MenuItem key="rename" onClick={handleRename}>
          <ListItemIcon><EditIcon fontSize="small" /></ListItemIcon>
          <ListItemText primary="Rename" primaryTypographyProps={{ fontSize: 13 }} />
        </MenuItem>,
        <Divider key="div" />,
        <MenuItem key="delete" onClick={handleDelete} sx={{ color: 'error.main' }}>
          <ListItemIcon sx={{ color: 'error.main' }}><DeleteIcon fontSize="small" /></ListItemIcon>
          <ListItemText primary="Delete" primaryTypographyProps={{ fontSize: 13 }} />
        </MenuItem>,
      ]}
    </Menu>
  );
}
