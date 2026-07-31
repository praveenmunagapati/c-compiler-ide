import { useState, useEffect, useRef } from 'react';
import { useIDE } from '../hooks/useIDEStore';
import { fileIcon, esc } from '../lib/utils';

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
    <div className="palette-overlay" onClick={(e) => { if (e.target === e.currentTarget) actions.closePalette(); }}>
      <div className="palette-card">
        <div className="palette-input-wrapper">
          <span className="palette-prefix">{state.paletteMode === 'commands' ? '>' : ''}</span>
          <input
            ref={inputRef}
            type="text"
            className="palette-input"
            placeholder={state.paletteMode === 'commands' ? 'Type a command to run...' : 'Search files by name...'}
            value={query}
            onChange={(e) => { setQuery(e.target.value); setSelectedIndex(0); }}
            onKeyDown={handleKeyDown}
            autoComplete="off"
            spellCheck="false"
          />
        </div>
        <div className="palette-results">
          {filtered.length === 0 ? (
            <div className="palette-item"><span className="dim">No matching results</span></div>
          ) : (
            filtered.map((item, index) => (
              <div
                key={index}
                className={`palette-item ${index === safeIndex ? 'active' : ''}`}
                onClick={() => { actions.closePalette(); item.action(); }}
              >
                <div className="palette-item-left">
                  <i className={`codicon ${state.paletteMode === 'commands' ? 'codicon-terminal' : fileIcon(item.label).icon}`}></i>
                  <span>{item.label}</span>
                </div>
                <span className="palette-item-shortcut">{item.shortcut}</span>
              </div>
            ))
          )}
        </div>
        <div className="palette-footer">
          <span><kbd>↑</kbd> <kbd>↓</kbd> to navigate</span>
          <span><kbd>↵</kbd> to select</span>
          <span><kbd>esc</kbd> to dismiss</span>
        </div>
      </div>
    </div>
  );
}
