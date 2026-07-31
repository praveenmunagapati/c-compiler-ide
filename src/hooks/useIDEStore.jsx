import { createContext, useContext, useReducer, useRef, useCallback, useEffect } from 'react';
import { createVFS } from '../lib/vfs';
import { PRESETS } from '../lib/presets';
import { langFromExt } from '../lib/utils';

const IDEContext = createContext(null);

const initialState = {
  // VFS
  fileList: [],
  vfsVersion: 0,

  // Tabs
  openTabs: [],
  activeTab: null,

  // Sidebar
  sidebarView: 'explorer',
  sidebarCollapsed: false,

  // Bottom panel
  panelTab: 'terminal',
  panelCollapsed: false,

  // Terminal logs
  terminalLines: [
    { text: 'C Compiler IDE — Integrated Terminal [C11 WASM Runtime].', type: 'sys' },
    { text: 'Type code or press ▶ Run (Ctrl+Enter) to execute your C module.', type: 'sys' },
  ],
  outputLines: [
    { text: 'C Compiler Pipeline Output Log — Ready.', type: 'sys' },
  ],
  debugLines: [
    { text: 'WebAssembly Runtime Debug Console — Idle. Type an expression or variable name below to evaluate.', type: 'sys' },
  ],

  // Build status
  buildStatus: { type: 'success', text: 'Ready' },

  // Diagnostics
  errors: [],
  warnings: [],

  // Compilation outputs
  compilationOutputs: {
    pp: '// Preprocessed C output will appear here after building.',
    ast: '// AST tree output will appear here after building.',
    wat: ';; WebAssembly Text Format will appear here after building.',
    sec: '=== WASM Sections Summary ===\n\nNo build executed yet.',
    activeStage: 'pp',
  },

  // Debugger
  debuggerActive: false,
  debuggerPaused: false,
  debugCurrentLine: 1,
  breakpoints: [],
  debugVariables: [],
  debugHeap: [],

  // Settings
  settings: {
    theme: 'vscode-theme-dark-modern',
    fontSize: 14,
    tabSize: 4,
    minimap: false,
    wordWrap: true,
  },

  // Command palette
  paletteOpen: false,
  paletteMode: 'commands',

  // Modal
  modalOpen: false,
  modalConfig: null,

  // Context menu
  contextMenuOpen: false,
  contextMenuPos: { x: 0, y: 0 },
  contextMenuTarget: null,

  // Memory visualizer step
  tutorStep: 0,
  tutorTrace: [],
};

function ideReducer(state, action) {
  switch (action.type) {
    case 'SET_FILE_LIST':
      return { ...state, fileList: action.payload, vfsVersion: state.vfsVersion + 1 };

    case 'OPEN_TAB': {
      const path = action.payload;
      const openTabs = state.openTabs.includes(path) ? state.openTabs : [...state.openTabs, path];
      return { ...state, openTabs, activeTab: path };
    }

    case 'CLOSE_TAB': {
      const path = action.payload;
      const idx = state.openTabs.indexOf(path);
      if (idx === -1) return state;
      const newTabs = state.openTabs.filter(t => t !== path);
      let newActive = state.activeTab;
      if (state.activeTab === path) {
        newActive = newTabs.length > 0 ? newTabs[Math.min(idx, newTabs.length - 1)] : null;
      }
      return { ...state, openTabs: newTabs, activeTab: newActive };
    }

    case 'SET_ACTIVE_TAB':
      return { ...state, activeTab: action.payload };

    case 'RENAME_TAB': {
      const { oldPath, newPath } = action.payload;
      const newTabs = state.openTabs.map(t => t === oldPath ? newPath : t);
      const newActive = state.activeTab === oldPath ? newPath : state.activeTab;
      return { ...state, openTabs: newTabs, activeTab: newActive };
    }

    case 'SET_SIDEBAR_VIEW':
      return { ...state, sidebarView: action.payload, sidebarCollapsed: false };

    case 'TOGGLE_SIDEBAR':
      return { ...state, sidebarCollapsed: !state.sidebarCollapsed };

    case 'SET_SIDEBAR_COLLAPSED':
      return { ...state, sidebarCollapsed: action.payload };

    case 'SET_PANEL_TAB':
      return { ...state, panelTab: action.payload, panelCollapsed: false };

    case 'TOGGLE_PANEL':
      return { ...state, panelCollapsed: !state.panelCollapsed };

    case 'SET_PANEL_COLLAPSED':
      return { ...state, panelCollapsed: action.payload };

    case 'ADD_TERMINAL_LINE':
      return { ...state, terminalLines: [...state.terminalLines, action.payload] };

    case 'CLEAR_TERMINAL':
      return { ...state, terminalLines: [] };

    case 'SET_TERMINAL_LINES':
      return { ...state, terminalLines: action.payload };

    case 'ADD_OUTPUT_LINE':
      return { ...state, outputLines: [...state.outputLines, action.payload] };

    case 'CLEAR_OUTPUT':
      return { ...state, outputLines: [] };

    case 'ADD_DEBUG_LINE':
      return { ...state, debugLines: [...state.debugLines, action.payload] };

    case 'CLEAR_DEBUG':
      return { ...state, debugLines: [] };

    case 'CLEAR_ALL_LOGS':
      return { ...state, terminalLines: [], outputLines: [], debugLines: [] };

    case 'SET_BUILD_STATUS':
      return { ...state, buildStatus: action.payload };

    case 'SET_DIAGNOSTICS':
      return { ...state, errors: action.payload.errors || [], warnings: action.payload.warnings || [] };

    case 'SET_COMPILATION_OUTPUTS':
      return { ...state, compilationOutputs: { ...state.compilationOutputs, ...action.payload } };

    case 'SET_ACTIVE_STAGE':
      return { ...state, compilationOutputs: { ...state.compilationOutputs, activeStage: action.payload } };

    case 'SET_DEBUGGER_STATE':
      return { ...state, ...action.payload };

    case 'SET_BREAKPOINTS':
      return { ...state, breakpoints: action.payload };

    case 'SET_SETTINGS':
      return { ...state, settings: { ...state.settings, ...action.payload } };

    case 'OPEN_PALETTE':
      return { ...state, paletteOpen: true, paletteMode: action.payload || 'commands' };

    case 'CLOSE_PALETTE':
      return { ...state, paletteOpen: false };

    case 'OPEN_MODAL':
      return { ...state, modalOpen: true, modalConfig: action.payload };

    case 'CLOSE_MODAL':
      return { ...state, modalOpen: false, modalConfig: null };

    case 'OPEN_CONTEXT_MENU':
      return {
        ...state,
        contextMenuOpen: true,
        contextMenuPos: action.payload.pos,
        contextMenuTarget: action.payload.target,
      };

    case 'CLOSE_CONTEXT_MENU':
      return { ...state, contextMenuOpen: false, contextMenuTarget: null };

    case 'SET_TUTOR_STATE':
      return { ...state, ...action.payload };

    case 'VFS_UPDATED':
      return { ...state, vfsVersion: state.vfsVersion + 1 };

    default:
      return state;
  }
}

export function IDEProvider({ children }) {
  const [state, dispatch] = useReducer(ideReducer, initialState);
  const vfsRef = useRef(null);
  const editorRef = useRef(null);
  const monacoRef = useRef(null);
  const modelsRef = useRef({});

  // Initialize VFS once
  if (!vfsRef.current) {
    vfsRef.current = createVFS();
  }

  const vfs = vfsRef.current;

  // Subscribe to VFS changes
  useEffect(() => {
    const unsub = vfs.subscribe(() => {
      dispatch({ type: 'SET_FILE_LIST', payload: vfs.list() });
    });
    // Initialize with default file
    vfs.write('main.c', PRESETS.linkedlist[1], { language: 'c' });
    return unsub;
  }, [vfs]);

  // Helper actions
  const actions = {
    vfs,
    getEditor: () => editorRef.current,
    setEditor: (ed) => { editorRef.current = ed; },
    getMonaco: () => monacoRef.current,
    setMonaco: (m) => { monacoRef.current = m; },
    getModels: () => modelsRef.current,

    openTab: (path) => {
      if (!vfs.exists(path)) return;
      dispatch({ type: 'OPEN_TAB', payload: path });
    },

    closeTab: (path) => {
      dispatch({ type: 'CLOSE_TAB', payload: path });
      const model = modelsRef.current[path];
      if (model) {
        model.dispose();
        delete modelsRef.current[path];
      }
    },

    setActiveTab: (path) => {
      dispatch({ type: 'SET_ACTIVE_TAB', payload: path });
    },

    renameTab: (oldPath, newPath) => {
      dispatch({ type: 'RENAME_TAB', payload: { oldPath, newPath } });
      if (modelsRef.current[oldPath]) {
        modelsRef.current[newPath] = modelsRef.current[oldPath];
        delete modelsRef.current[oldPath];
      }
    },

    switchSidebarView: (view) => {
      if (state.sidebarView === view && !state.sidebarCollapsed) {
        dispatch({ type: 'TOGGLE_SIDEBAR' });
      } else {
        dispatch({ type: 'SET_SIDEBAR_VIEW', payload: view });
      }
    },

    toggleSidebar: () => dispatch({ type: 'TOGGLE_SIDEBAR' }),

    switchPanelTab: (tab) => dispatch({ type: 'SET_PANEL_TAB', payload: tab }),
    togglePanel: () => dispatch({ type: 'TOGGLE_PANEL' }),
    collapsePanel: () => dispatch({ type: 'SET_PANEL_COLLAPSED', payload: true }),

    termLog: (text, type = 'sys') => dispatch({ type: 'ADD_TERMINAL_LINE', payload: { text, type } }),
    clearTerminal: () => dispatch({ type: 'CLEAR_TERMINAL' }),
    setTerminalLines: (lines) => dispatch({ type: 'SET_TERMINAL_LINES', payload: lines }),
    outputLog: (text) => dispatch({ type: 'ADD_OUTPUT_LINE', payload: { text, type: 'sys' } }),
    clearOutput: () => dispatch({ type: 'CLEAR_OUTPUT' }),
    debugLog: (text) => dispatch({ type: 'ADD_DEBUG_LINE', payload: { text, type: 'out' } }),
    clearDebug: () => dispatch({ type: 'CLEAR_DEBUG' }),
    clearAllLogs: () => dispatch({ type: 'CLEAR_ALL_LOGS' }),

    setBuildStatus: (type, text) => dispatch({ type: 'SET_BUILD_STATUS', payload: { type, text } }),
    setDiagnostics: (errors, warnings) => dispatch({ type: 'SET_DIAGNOSTICS', payload: { errors, warnings } }),
    setCompilationOutputs: (data) => dispatch({ type: 'SET_COMPILATION_OUTPUTS', payload: data }),
    setActiveStage: (stage) => dispatch({ type: 'SET_ACTIVE_STAGE', payload: stage }),

    setDebuggerState: (data) => dispatch({ type: 'SET_DEBUGGER_STATE', payload: data }),
    setBreakpoints: (bps) => dispatch({ type: 'SET_BREAKPOINTS', payload: bps }),

    setSettings: (data) => dispatch({ type: 'SET_SETTINGS', payload: data }),

    openPalette: (mode) => dispatch({ type: 'OPEN_PALETTE', payload: mode }),
    closePalette: () => dispatch({ type: 'CLOSE_PALETTE' }),

    openModal: (config) => dispatch({ type: 'OPEN_MODAL', payload: config }),
    closeModal: () => dispatch({ type: 'CLOSE_MODAL' }),

    openContextMenu: (pos, target) => dispatch({ type: 'OPEN_CONTEXT_MENU', payload: { pos, target } }),
    closeContextMenu: () => dispatch({ type: 'CLOSE_CONTEXT_MENU' }),

    setTutorState: (data) => dispatch({ type: 'SET_TUTOR_STATE', payload: data }),

    dispatch,
  };

  return (
    <IDEContext.Provider value={{ state, actions }}>
      {children}
    </IDEContext.Provider>
  );
}

export function useIDE() {
  const ctx = useContext(IDEContext);
  if (!ctx) throw new Error('useIDE must be used within IDEProvider');
  return ctx;
}
