import { useState, useEffect, useRef } from 'react';
import { useIDE } from '../hooks/useIDEStore';
import { fileIcon } from '../lib/utils';
import Dialog from '@mui/material/Dialog';
import TextField from '@mui/material/TextField';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import InputAdornment from '@mui/material/InputAdornment';
import SearchIcon from '@mui/icons-material/Search';
import TerminalIcon from '@mui/icons-material/Terminal';
import CodeIcon from '@mui/icons-material/Code';

export default function CommandPalette({ onRun, onBuild }) {
  const { state, actions } = useIDE();
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef(null);

  useEffect(() => {
    if (state.paletteOpen) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [state.paletteOpen]);

  if (!state.paletteOpen) return null;

  const items = state.paletteMode === 'commands' ? [
    { label: 'View Flowchart Graph (Mermaid.js)', shortcut: '', action: () => actions.switchPanelTab('flowchart') },
    { label: 'View Algorithm Steps', shortcut: '', action: () => actions.switchPanelTab('algorithm') },
    { label: 'View Compilation Stages Output', shortcut: '', action: () => actions.switchPanelTab('stages') },
    { label: 'Start Debugging (F5)', shortcut: 'F5', action: () => {} },
    { label: 'Run C Program (Build & Execute)', shortcut: 'Ctrl+Enter', action: () => onRun?.() },
    { label: 'Build Target to WebAssembly', shortcut: '', action: () => onBuild?.() },
    { label: 'Create New File', shortcut: 'Ctrl+N', action: () => {
      actions.openModal({
        title: 'Create New File',
        desc: 'Enter file name:',
        placeholder: 'untitled.c',
        defaultValue: 'my_program.c',
        confirmText: 'Create File',
        onConfirm: (name) => {
          if (!name) return;
          if (!name.includes('.')) name += '.c';
          actions.vfs.write(name, `// ${name}\n#include <stdio.h>\n\nint main(void) {\n    printf("Hello!\\n");\n    return 0;\n}\n`);
          actions.openTab(name);
        }
      });
    }},
    { label: 'Toggle Primary Sidebar', shortcut: 'Ctrl+B', action: () => actions.toggleSidebar() },
    { label: 'Toggle Integrated Terminal Panel', shortcut: 'Ctrl+`', action: () => actions.togglePanel() },
    { label: 'Switch View: File Explorer', shortcut: 'Ctrl+Shift+E', action: () => actions.switchSidebarView('explorer') },
    { label: 'Switch View: Global Search', shortcut: 'Ctrl+Shift+F', action: () => actions.switchSidebarView('search') },
    { label: 'Switch View: Run and Debug', shortcut: 'Ctrl+Shift+D', action: () => actions.switchSidebarView('debug') },
    { label: 'Switch View: IDE Settings', shortcut: '', action: () => actions.switchSidebarView('settings') },
    { label: 'Clear Terminal Output', shortcut: '', action: () => actions.clearAllLogs() },
  ] : state.fileList.map(path => ({
    label: path,
    shortcut: fileIcon(path).cls,
    action: () => actions.openTab(path),
  }));

  const filtered = items.filter(item => item.label.toLowerCase().includes(query.toLowerCase()));
  const safeIndex = Math.max(0, Math.min(selectedIndex, filtered.length - 1));

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((safeIndex + 1) % (filtered.length || 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((safeIndex - 1 + (filtered.length || 1)) % (filtered.length || 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filtered[safeIndex]) {
        actions.closePalette();
        filtered[safeIndex].action();
      }
    } else if (e.key === 'Escape') {
      actions.closePalette();
    }
  };

  return (
    <Dialog
      open={state.paletteOpen}
      onClose={() => actions.closePalette()}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: 6,
          bgcolor: 'surface.containerHigh',
          border: 1,
          borderColor: 'divider',
          boxShadow: 24,
          top: -80,
        },
      }}
    >
      <Box sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>
        <TextField
          inputRef={inputRef}
          fullWidth
          size="small"
          placeholder={state.paletteMode === 'commands' ? 'Type a command to run...' : 'Search files by name...'}
          value={query}
          onChange={(e) => { setQuery(e.target.value); setSelectedIndex(0); }}
          onKeyDown={handleKeyDown}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon color="primary" />
              </InputAdornment>
            ),
          }}
          sx={{ '& .MuiOutlinedInput-root': { borderRadius: 9999 } }}
        />
      </Box>

      <List disablePadding sx={{ maxHeight: 320, overflowY: 'auto', py: 1 }}>
        {filtered.length === 0 ? (
          <Typography variant="body2" sx={{ p: 2, color: 'text.secondary', textAlign: 'center' }}>
            No matching results
          </Typography>
        ) : (
          filtered.map((item, index) => (
            <ListItemButton
              key={index}
              selected={index === safeIndex}
              onClick={() => { actions.closePalette(); item.action(); }}
              sx={{ py: 1, px: 3, '&.Mui-selected': { bgcolor: 'secondary.dark', color: 'secondary.contrastText' } }}
            >
              <ListItemIcon sx={{ minWidth: 36, color: 'primary.main' }}>
                {state.paletteMode === 'commands' ? <TerminalIcon fontSize="small" /> : <CodeIcon fontSize="small" />}
              </ListItemIcon>
              <ListItemText primary={item.label} primaryTypographyProps={{ fontSize: 13, fontWeight: 500 }} />
              {item.shortcut && (
                <Typography variant="caption" sx={{ fontFamily: 'monospace', color: 'text.secondary' }}>
                  {item.shortcut}
                </Typography>
              )}
            </ListItemButton>
          ))
        )}
      </List>

      <Box sx={{ px: 3, py: 1, borderTop: 1, borderColor: 'divider', bgcolor: 'surface.main', display: 'flex', gap: 2, fontSize: 11, color: 'text.secondary' }}>
        <span><strong>↑ ↓</strong> navigate</span>
        <span><strong>↵</strong> select</span>
        <span><strong>esc</strong> dismiss</span>
      </Box>
    </Dialog>
  );
}
