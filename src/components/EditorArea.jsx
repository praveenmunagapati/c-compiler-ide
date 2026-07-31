import { useEffect, useRef } from 'react';
import { useIDE } from '../hooks/useIDEStore';
import { fileIcon, langFromExt } from '../lib/utils';
import Box from '@mui/material/Box';
import Tabs from '@mui/material/Tabs';
import Tab from '@mui/material/Tab';
import Breadcrumbs from '@mui/material/Breadcrumbs';
import Chip from '@mui/material/Chip';
import Paper from '@mui/material/Paper';
import Card from '@mui/material/Card';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import FolderIcon from '@mui/icons-material/Folder';
import CodeIcon from '@mui/icons-material/Code';
import CloseIcon from '@mui/icons-material/Close';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import DragIndicatorIcon from '@mui/icons-material/DragIndicator';
import SkipNextIcon from '@mui/icons-material/SkipNext';
import RedoIcon from '@mui/icons-material/Redo';
import StopIcon from '@mui/icons-material/Stop';
import RestartAltIcon from '@mui/icons-material/RestartAlt';
import NoteAddIcon from '@mui/icons-material/NoteAdd';
import TerminalIcon from '@mui/icons-material/Terminal';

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
            { token: 'keyword',  foreground: 'a8c7fa', fontStyle: 'bold' },
            { token: 'type',     foreground: '6ddb8c' },
            { token: 'string',   foreground: 'f7cb45' },
            { token: 'number',   foreground: 'bdc7dc' },
            { token: 'comment',  foreground: '8e9099', fontStyle: 'italic' },
          ],
          colors: {
            'editor.background':                '#111318',
            'editor.lineHighlightBackground':   '#1d2026',
            'editorLineNumber.foreground':       '#44474f',
            'editorLineNumber.activeForeground': '#c4c6d0',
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

        editor.onDidChangeModelContent(() => {
          const models = actions.getModels();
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

        editor.addAction({
          id: 'run-program',
          label: 'Build & Run Program',
          keybindings: [monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter],
          run: () => onRun && onRun(),
        });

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

  return (
    <>
      {/* MUI Tab Bar */}
      <Box sx={{ borderBottom: 1, borderColor: 'divider', bgcolor: 'surface.containerLow', minHeight: 40 }}>
        <Tabs
          value={state.activeTab || false}
          onChange={(e, val) => actions.openTab(val)}
          variant="scrollable"
          scrollButtons="auto"
          sx={{ minHeight: 40 }}
        >
          {state.openTabs.map(path => {
            const file = actions.vfs.read(path);
            return (
              <Tab
                key={path}
                value={path}
                label={
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <CodeIcon fontSize="small" sx={{ color: 'primary.main', fontSize: 16 }} />
                    <span>{path}</span>
                    {file?.dirty && (
                      <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: 'primary.main' }} />
                    )}
                    <IconButton
                      size="small"
                      onClick={(e) => {
                        e.stopPropagation();
                        actions.closeTab(path);
                        const models = actions.getModels();
                        if (models[path]) {
                          models[path].dispose();
                          delete models[path];
                        }
                      }}
                      sx={{ p: 0.2, ml: 0.5, color: 'text.secondary', '&:hover': { color: 'text.primary' } }}
                    >
                      <CloseIcon sx={{ fontSize: 13 }} />
                    </IconButton>
                  </Box>
                }
              />
            );
          })}
        </Tabs>
      </Box>

      {/* MUI Breadcrumbs */}
      <Box sx={{ px: 2, py: 0.6, borderBottom: 1, borderColor: 'divider', bgcolor: 'surface.containerLowest' }}>
        <Breadcrumbs separator="›" aria-label="breadcrumb" sx={{ fontSize: 12 }}>
          <Chip icon={<FolderIcon sx={{ fontSize: '14px !important' }} />} label="c-compiler-ide" size="small" variant="outlined" sx={{ height: 22, fontSize: 11 }} />
          <Chip icon={<CodeIcon sx={{ fontSize: '14px !important' }} />} label={activePath || 'None'} size="small" variant="outlined" sx={{ height: 22, fontSize: 11 }} />
          <Typography variant="caption" sx={{ fontSize: 12, color: 'text.secondary', fontWeight: 500 }}>
            main()
          </Typography>
        </Breadcrumbs>
      </Box>

      {/* Editor Container */}
      <Box className="editor-area" sx={{ flex: 1, position: 'relative', overflow: 'hidden', bgcolor: 'surface.containerLowest' }}>
        {/* MUI Floating Debug Bar */}
        {state.debuggerActive && (
          <Paper
            elevation={4}
            sx={{
              position: 'absolute',
              top: 12,
              left: '50%',
              transform: 'translateX(-50%)',
              zIndex: 30,
              display: 'flex',
              alignItems: 'center',
              gap: 0.5,
              py: 0.5,
              px: 1.5,
              borderRadius: 9999,
              bgcolor: 'surface.containerHigh',
              border: 1,
              borderColor: 'divider',
            }}
          >
            <DragIndicatorIcon fontSize="small" sx={{ color: 'text.disabled', cursor: 'grab' }} />
            <Tooltip title="Continue (F5)"><IconButton size="small" color="primary"><PlayArrowIcon fontSize="small" /></IconButton></Tooltip>
            <Tooltip title="Step Over (F10)"><IconButton size="small"><SkipNextIcon fontSize="small" /></IconButton></Tooltip>
            <Tooltip title="Step Into (F11)"><IconButton size="small"><RedoIcon fontSize="small" /></IconButton></Tooltip>
            <Tooltip title="Restart"><IconButton size="small"><RestartAltIcon fontSize="small" /></IconButton></Tooltip>
            <Tooltip title="Stop Debugging"><IconButton size="small" color="error"><StopIcon fontSize="small" /></IconButton></Tooltip>
          </Paper>
        )}

        <Box id="monaco-editor" ref={editorContainerRef} className={hasOpenTabs ? 'visible' : ''}></Box>

        {/* MUI Welcome Screen */}
        {!hasOpenTabs && (
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', p: 3 }}>
            <Card elevation={3} sx={{ maxWidth: 480, p: 4, textAlign: 'center', borderRadius: 6, bgcolor: 'surface.main', border: 1, borderColor: 'divider' }}>
              <CodeIcon sx={{ fontSize: 60, color: 'primary.main', mb: 2 }} />
              <Typography variant="h5" sx={{ fontWeight: 600, mb: 1 }}>
                C Compiler IDE
              </Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary', mb: 3 }}>
                Write, compile &amp; run C11 code in WebAssembly
              </Typography>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, alignItems: 'center', mb: 3 }}>
                <Button
                  variant="contained"
                  color="primary"
                  startIcon={<NoteAddIcon />}
                  onClick={() => {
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
                  }}
                  sx={{ width: 280, borderRadius: 9999, py: 1 }}
                >
                  New File (Ctrl+N)
                </Button>
                <Button
                  variant="outlined"
                  color="inherit"
                  startIcon={<TerminalIcon />}
                  onClick={() => actions.openPalette('commands')}
                  sx={{ width: 280, borderRadius: 9999, py: 1 }}
                >
                  Command Palette (Ctrl+Shift+P)
                </Button>
              </Box>
              <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1, textStyle: 'caption', color: 'text.secondary', fontSize: 12 }}>
                <Typography variant="caption"><Chip label="F5" size="small" sx={{ height: 20, fontSize: 10, mr: 0.5 }} /> Start Debugging</Typography>
                <Typography variant="caption"><Chip label="Ctrl+Enter" size="small" sx={{ height: 20, fontSize: 10, mr: 0.5 }} /> Build &amp; Run</Typography>
                <Typography variant="caption"><Chip label="Ctrl+P" size="small" sx={{ height: 20, fontSize: 10, mr: 0.5 }} /> Quick Open</Typography>
                <Typography variant="caption"><Chip label="Ctrl+Shift+P" size="small" sx={{ height: 20, fontSize: 10, mr: 0.5 }} /> Command Palette</Typography>
              </Box>
            </Card>
          </Box>
        )}
      </Box>
    </>
  );
}
