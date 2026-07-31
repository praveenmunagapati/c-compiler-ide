import { useEffect, useCallback } from 'react';
import { ThemeProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import Box from '@mui/material/Box';
import { IDEProvider, useIDE } from './hooks/useIDEStore';
import { theme } from './theme';
import Titlebar from './components/Titlebar';
import ActivityBar from './components/ActivityBar';
import Sidebar from './components/Sidebar';
import EditorArea from './components/EditorArea';
import BottomPanel from './components/BottomPanel';
import StatusBar from './components/StatusBar';
import CommandPalette from './components/CommandPalette';
import ContextMenu from './components/ContextMenu';
import Modal from './components/Modal';
import { runPipeline } from './lib/compiler';

function IDELayout() {
  const { state, actions } = useIDE();

  // Global keyboard shortcuts
  useEffect(() => {
    const handler = (e) => {
      const isCmdOrCtrl = e.ctrlKey || e.metaKey;

      if (e.key === 'F5') {
        e.preventDefault();
      } else if (isCmdOrCtrl && e.shiftKey && (e.key === 'P' || e.key === 'p')) {
        e.preventDefault();
        actions.openPalette('commands');
      } else if (e.key === 'F1') {
        e.preventDefault();
        actions.openPalette('commands');
      } else if (isCmdOrCtrl && (e.key === 'p' || e.key === 'P')) {
        e.preventDefault();
        actions.openPalette('files');
      } else if (isCmdOrCtrl && e.key === 'Enter') {
        e.preventDefault();
        handleRun(true);
      } else if (isCmdOrCtrl && (e.key === 's' || e.key === 'S')) {
        e.preventDefault();
        const path = state.activeTab;
        if (path) {
          const file = actions.vfs.read(path);
          if (file && !file.readOnly) {
            file.dirty = false;
            actions.setBuildStatus('success', `Saved ${path}`);
          }
        }
      } else if (isCmdOrCtrl && (e.key === 'n' || e.key === 'N')) {
        e.preventDefault();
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
      } else if (isCmdOrCtrl && (e.key === 'b' || e.key === 'B')) {
        e.preventDefault();
        actions.switchSidebarView(state.sidebarView);
      } else if (isCmdOrCtrl && (e.key === '`' || e.key === 'j' || e.key === 'J')) {
        e.preventDefault();
        actions.togglePanel();
      }
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [state.activeTab, state.sidebarView, actions]);

  // Close context menu on click
  useEffect(() => {
    const handler = () => {
      if (state.contextMenuOpen) actions.closeContextMenu();
    };
    document.addEventListener('click', handler);
    return () => document.removeEventListener('click', handler);
  }, [state.contextMenuOpen, actions]);

  const handleRun = useCallback((execute) => {
    const enrichedActions = {
      ...actions,
      getActiveTab: () => state.activeTab,
    };
    runPipeline(execute, actions.vfs, enrichedActions, { current: actions.getEditor() });
  }, [state.activeTab, actions]);

  const handleBuild = useCallback(() => handleRun(false), [handleRun]);

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100vh', width: '100vw', overflow: 'hidden', bgcolor: 'background.default' }}>
      <Titlebar onRun={() => handleRun(true)} onBuild={handleBuild} />
      <Box sx={{ display: 'flex', flex: 1, overflow: 'hidden', position: 'relative' }}>
        <ActivityBar />
        <Sidebar />
        <Box className="sidebar-resize" />
        <Box component="main" className="workbench" sx={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden', minWidth: 0 }}>
          <EditorArea onRun={() => handleRun(true)} />
          <Box className="terminal-resize" />
          <BottomPanel />
        </Box>
      </Box>
      <StatusBar />
      <CommandPalette onRun={() => handleRun(true)} onBuild={handleBuild} />
      <ContextMenu />
      <Modal />
    </Box>
  );
}

export default function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <IDEProvider>
        <IDELayout />
      </IDEProvider>
    </ThemeProvider>
  );
}
