import { useIDE } from '../../hooks/useIDEStore';
import { fileIcon, esc } from '../../lib/utils';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Divider from '@mui/material/Divider';
import Tooltip from '@mui/material/Tooltip';
import NoteAddIcon from '@mui/icons-material/NoteAdd';
import ClearAllIcon from '@mui/icons-material/ClearAll';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import InsertDriveFileIcon from '@mui/icons-material/InsertDriveFile';
import CodeIcon from '@mui/icons-material/Code';
import AccountTreeIcon from '@mui/icons-material/AccountTree';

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
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', px: 2, py: 1.2, borderBottom: 1, borderColor: 'divider' }}>
        <Typography variant="overline" sx={{ fontWeight: 700, letterSpacing: 1, color: 'primary.main', fontSize: 11 }}>
          EXPLORER
        </Typography>
        <Box sx={{ display: 'flex', gap: 0.5 }}>
          <Tooltip title="New File (Ctrl+N)">
            <IconButton size="small" onClick={handleNewFile} sx={{ color: 'text.secondary' }}>
              <NoteAddIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="Clear Workspace">
            <IconButton size="small" onClick={() => {
              const active = state.activeTab;
              state.fileList.forEach(p => { if (p !== active) { actions.vfs.remove(p); actions.closeTab(p); }});
            }} sx={{ color: 'text.secondary' }}>
              <ClearAllIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Box>
      </Box>

      <Box sx={{ flex: 1, overflowY: 'auto', py: 1 }}>
        {/* Open Editors Section */}
        <Typography variant="caption" sx={{ display: 'block', px: 2, py: 0.8, fontWeight: 700, color: 'text.secondary', letterSpacing: 0.5 }}>
          OPEN EDITORS
        </Typography>
        <List disablePadding>
          {state.openTabs.map(path => {
            const file = actions.vfs.read(path);
            const isActive = path === state.activeTab;
            return (
              <ListItemButton
                key={path}
                onClick={() => actions.openTab(path)}
                selected={isActive}
                sx={{
                  py: 0.6,
                  px: 2.5,
                  borderRadius: '0 9999px 9999px 0',
                  mr: 1,
                  '&.Mui-selected': { bgcolor: 'secondary.dark', color: 'secondary.contrastText' },
                }}
              >
                <ListItemIcon sx={{ minWidth: 28, color: 'primary.main' }}>
                  <CodeIcon fontSize="small" />
                </ListItemIcon>
                <ListItemText
                  primary={path}
                  primaryTypographyProps={{ fontSize: 13, noWrap: true, fontWeight: isActive ? 600 : 400 }}
                />
                {file?.dirty && (
                  <Box sx={{ width: 7, height: 7, borderRadius: '50%', bgcolor: 'primary.main', ml: 1 }} />
                )}
              </ListItemButton>
            );
          })}
        </List>

        <Divider sx={{ my: 1 }} />

        {/* Project Files Section */}
        <Typography variant="caption" sx={{ display: 'block', px: 2, py: 0.8, fontWeight: 700, color: 'text.secondary', letterSpacing: 0.5 }}>
          C-COMPILER-IDE
        </Typography>
        <List disablePadding>
          {state.fileList.map(path => {
            const file = actions.vfs.read(path);
            const isActive = path === state.activeTab;
            return (
              <ListItemButton
                key={path}
                onClick={() => actions.openTab(path)}
                selected={isActive}
                onContextMenu={(e) => {
                  e.preventDefault();
                  actions.openContextMenu({ x: e.clientX, y: e.clientY }, path);
                }}
                sx={{
                  py: 0.6,
                  px: 2.5,
                  borderRadius: '0 9999px 9999px 0',
                  mr: 1,
                  '&.Mui-selected': { bgcolor: 'secondary.dark', color: 'secondary.contrastText' },
                  '&:hover .file-actions': { display: 'flex' },
                }}
              >
                <ListItemIcon sx={{ minWidth: 28, color: 'primary.main' }}>
                  <CodeIcon fontSize="small" />
                </ListItemIcon>
                <ListItemText
                  primary={path}
                  primaryTypographyProps={{ fontSize: 13, noWrap: true, fontWeight: isActive ? 600 : 400 }}
                />
                {!file?.readOnly && (
                  <Box className="file-actions" sx={{ display: 'none', gap: 0.5, ml: 'auto' }}>
                    <IconButton size="small" onClick={(e) => { e.stopPropagation(); handleRename(path); }} sx={{ p: 0.3, color: 'text.secondary' }}>
                      <EditIcon sx={{ fontSize: 14 }} />
                    </IconButton>
                    <IconButton size="small" onClick={(e) => { e.stopPropagation(); handleDelete(path); }} sx={{ p: 0.3, color: 'error.main' }}>
                      <DeleteIcon sx={{ fontSize: 14 }} />
                    </IconButton>
                  </Box>
                )}
              </ListItemButton>
            );
          })}
        </List>
      </Box>
    </>
  );
}
