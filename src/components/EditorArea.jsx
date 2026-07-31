import { useEffect, useRef, useCallback } from 'react';
import { useIDE } from '../hooks/useIDEStore';
import { fileIcon, langFromExt } from '../lib/utils';

export default function EditorArea({ onRun }) {
  const { state, actions } = useIDE();
  const editorContainerRef = useRef(null);
  const bootedRef = useRef(false);

  // Boot Monaco editor
  useEffect(() => {
    if (bootedRef.current) return;

    const tryBoot = () => {
      if (typeof window.require === 'undefined' || typeof window.require.config === 'undefined') {
        setTimeout(tryBoot, 80);
        return;
      }
      bootedRef.current = true;

      window.require.config({
        paths: { vs: 'https://cdnjs.cloudflare.com/ajax/libs/monaco-editor/0.45.0/min/vs' }
      });

      window.require(['vs/editor/editor.main'], () => {
        const monaco = window.monaco;
        actions.setMonaco(monaco);

        monaco.editor.defineTheme('ide-slate-dark', {
          base: 'vs-dark', inherit: true,
          rules: [
            { token: 'keyword',  foreground: '569cd6', fontStyle: 'bold' },
            { token: 'type',     foreground: '4ec9b0' },
            { token: 'string',   foreground: 'ce9178' },
            { token: 'number',   foreground: 'b5cea8' },
            { token: 'comment',  foreground: '6a9955', fontStyle: 'italic' },
          ],
          colors: {
            'editor.background':                '#1e1e1e',
            'editor.lineHighlightBackground':   '#2a2d2e',
            'editorLineNumber.foreground':       '#858585',
            'editorLineNumber.activeForeground': '#c6c6c6',
          }
        });

        const editor = monaco.editor.create(editorContainerRef.current, {
          theme: 'ide-slate-dark',
          fontFamily: "'JetBrains Mono', 'Fira Code', Consolas, monospace",
          fontSize: 14,
          lineHeight: 22,
          minimap: { enabled: false },
          automaticLayout: true,
          tabSize: 4,
          scrollBeyondLastLine: false,
          padding: { top: 10, bottom: 10 },
          renderWhitespace: 'selection',
          bracketPairColorization: { enabled: true },
          wordWrap: 'on',
          glyphMargin: true,
        });

        actions.setEditor(editor);

        // Breakpoint toggling via glyph margin click
        editor.onMouseDown((e) => {
          if (e.target.type === monaco.editor.MouseTargetType.GUTTER_GLYPH_MARGIN) {
            const line = e.target.position.lineNumber;
            const bps = [...(state.breakpoints || [])];
            const idx = bps.indexOf(line);
            if (idx >= 0) bps.splice(idx, 1);
            else bps.push(line);
            actions.setBreakpoints(bps);
          }
        });

        // Cursor position update
        editor.onDidChangeCursorPosition((e) => {
          // Status bar reads this from editor directly
        });

        // Content change syncs to VFS
        editor.onDidChangeModelContent(() => {
          const models = actions.getModels();
          const openTabs = document.querySelectorAll ? null : null; // placeholder
          // Find which model this is
          for (const [path, model] of Object.entries(models)) {
            if (editor.getModel() === model) {
              const file = actions.vfs.read(path);
              if (file && !file.readOnly) {
                file.content = editor.getValue();
                file.dirty = true;
              }
              break;
            }
          }
        });

        // Keyboard actions
        editor.addAction({
          id: 'run-program',
          label: 'Build & Run Program',
          keybindings: [monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter],
          run: () => onRun && onRun(),
        });

        editor.addAction({
          id: 'save-file',
          label: 'Save File',
          keybindings: [monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS],
          run: () => {
            // Mark as not dirty
          },
        });

        // Open default tab
        if (actions.vfs.exists('main.c')) {
          actions.openTab('main.c');
        }
      });
    };

    tryBoot();
  }, []);

  // Switch editor model when active tab changes
  useEffect(() => {
    const editor = actions.getEditor();
    const monaco = actions.getMonaco();
    if (!editor || !monaco || !state.activeTab) return;

    const path = state.activeTab;
    if (!actions.vfs.exists(path)) return;

    const file = actions.vfs.read(path);
    const models = actions.getModels();
    const lang = file.language || langFromExt(path);
    const uri = monaco.Uri.parse('vfs:///' + path);

    let model = models[path];
    if (!model) {
      model = monaco.editor.getModel(uri);
      if (!model) {
        model = monaco.editor.createModel(file.content, lang, uri);
      } else {
        if (model.getValue() !== file.content) {
          model.setValue(file.content);
        }
        monaco.editor.setModelLanguage(model, lang);
      }
      models[path] = model;
    }

    editor.setModel(model);
    editor.updateOptions({ readOnly: file.readOnly || false });

    const editorEl = editorContainerRef.current;
    if (editorEl) editorEl.classList.add('visible');

    setTimeout(() => editor.layout(), 10);
  }, [state.activeTab, state.vfsVersion]);

  const activePath = state.activeTab;
  const hasOpenTabs = state.openTabs.length > 0;
  const activeFile = activePath ? actions.vfs.read(activePath) : null;

  return (
    <>
      {/* Tab Bar */}
      <div className="tab-bar-container">
        <div className="tab-bar">
          {state.openTabs.map(path => {
            const file = actions.vfs.read(path);
            const ic = fileIcon(path);
            return (
              <div
                key={path}
                className={`tab ${path === state.activeTab ? 'active' : ''}`}
                onClick={() => actions.openTab(path)}
              >
                <i className={`codicon ${ic.icon} tab-icon ${ic.cls}`}></i>
                <span className="tab-label">{path}</span>
                {file?.dirty && <span className="tab-dirty-dot" title="Unsaved changes"></span>}
                <span
                  className="tab-close codicon codicon-close"
                  onClick={(e) => {
                    e.stopPropagation();
                    actions.closeTab(path);
                    const models = actions.getModels();
                    if (models[path]) {
                      models[path].dispose();
                      delete models[path];
                    }
                  }}
                ></span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Breadcrumbs */}
      <div className="breadcrumbs-bar">
        <i className="codicon codicon-folder"></i>
        <span>c-compiler-ide</span>
        <i className="codicon codicon-chevron-right breadcrumb-sep"></i>
        <i className={`codicon ${activePath ? fileIcon(activePath).icon : 'codicon-file-code'} ${activePath ? fileIcon(activePath).cls : ''}`}></i>
        <span>{activePath || 'None'}</span>
        <i className="codicon codicon-chevron-right breadcrumb-sep"></i>
        <i className="codicon codicon-symbol-method"></i>
        <span>main()</span>
      </div>

      {/* Editor Area */}
      <div className="editor-area">
        {/* Debug Floating Bar */}
        <div className={`debug-floating-bar ${state.debuggerActive ? '' : 'hidden'}`}>
          <div className="debug-bar-handle"><i className="codicon codicon-grip-dots-vertical"></i></div>
          <button className="debug-bar-btn" title="Continue (F5)"><i className="codicon codicon-play"></i></button>
          <button className="debug-bar-btn" title="Step Over (F10)"><i className="codicon codicon-debug-step-over"></i></button>
          <button className="debug-bar-btn" title="Step Into (F11)"><i className="codicon codicon-debug-step-into"></i></button>
          <button className="debug-bar-btn" title="Step Out (Shift+F11)"><i className="codicon codicon-debug-step-out"></i></button>
          <button className="debug-bar-btn" title="Restart"><i className="codicon codicon-debug-restart"></i></button>
          <button className="debug-bar-btn danger" title="Stop Debugging"><i className="codicon codicon-debug-stop"></i></button>
        </div>

        <div id="monaco-editor" ref={editorContainerRef} className={hasOpenTabs ? 'visible' : ''}></div>

        {/* Welcome screen */}
        <div className={`welcome-screen ${hasOpenTabs ? 'hidden' : ''}`}>
          <div className="welcome-card">
            <div className="welcome-icon">
              <i className="codicon codicon-vscode"></i>
            </div>
            <h2>C Compiler IDE</h2>
            <p>Write, compile &amp; run C11 code — powered by WebAssembly</p>
            <div className="welcome-actions">
              <button className="welcome-btn welcome-btn-primary" onClick={() => {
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
              }}>
                <i className="codicon codicon-new-file"></i> New File (Ctrl+N)
              </button>
              <button className="welcome-btn welcome-btn-secondary" onClick={() => actions.openPalette('commands')}>
                <i className="codicon codicon-terminal"></i> Command Palette (Ctrl+Shift+P)
              </button>
            </div>
            <div className="welcome-shortcuts">
              <div className="shortcut-item"><kbd>F5</kbd> <span>Start Debugging</span></div>
              <div className="shortcut-item"><kbd>Ctrl</kbd>+<kbd>Enter</kbd> <span>Build &amp; Run</span></div>
              <div className="shortcut-item"><kbd>Ctrl</kbd>+<kbd>P</kbd> <span>Quick Open File</span></div>
              <div className="shortcut-item"><kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>P</kbd> <span>Command Palette</span></div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
