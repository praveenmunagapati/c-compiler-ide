import { useRef, useEffect, useState, useCallback } from 'react';
import { useIDE } from '../hooks/useIDEStore';
import { esc } from '../lib/utils';
import { parseCToMermaid, renderMermaid } from '../lib/flowchart';
import { parseCToAlgorithmSteps } from '../lib/algorithm';
import { simulateCProgram } from '../lib/memoryVisualizer';

const PANEL_TABS = [
  { id: 'terminal', icon: 'codicon-terminal', label: 'TERMINAL' },
  { id: 'tutor', icon: 'codicon-graph', label: 'VISUAL TUTOR' },
  { id: 'flowchart', icon: 'codicon-git-merge', label: 'FLOWCHART' },
  { id: 'algorithm', icon: 'codicon-list-ordered', label: 'ALGORITHM' },
  { id: 'stages', icon: 'codicon-circuit-board', label: 'COMPILATION STAGES' },
  { id: 'problems', icon: 'codicon-error', label: 'PROBLEMS' },
  { id: 'output', icon: 'codicon-output', label: 'OUTPUT' },
  { id: 'debug', icon: 'codicon-debug-console', label: 'DEBUG CONSOLE' },
];

export default function BottomPanel() {
  const { state, actions } = useIDE();
  const flowchartRef = useRef(null);
  const [tutorStep, setTutorStep] = useState(0);
  const [tutorTrace, setTutorTrace] = useState([]);
  const [debugInput, setDebugInput] = useState('');

  const totalProblems = (state.errors?.length || 0) + (state.warnings?.length || 0);

  // Render flowchart when panel is active
  useEffect(() => {
    if (state.panelTab === 'flowchart' && flowchartRef.current) {
      const path = state.activeTab;
      if (path && actions.vfs.exists(path)) {
        const file = actions.vfs.read(path);
        if (file) {
          const dsl = parseCToMermaid(file.content);
          renderMermaid(flowchartRef.current, dsl, 'svg-panel-fc');
        }
      }
    }
  }, [state.panelTab, state.activeTab, state.vfsVersion]);

  // Generate tutor trace
  useEffect(() => {
    if (state.panelTab === 'tutor') {
      const path = state.activeTab || 'main.c';
      if (path && actions.vfs.exists(path)) {
        const file = actions.vfs.read(path);
        if (file) {
          const trace = simulateCProgram(file.content);
          setTutorTrace(trace);
          setTutorStep(0);
        }
      }
    }
  }, [state.panelTab, state.activeTab, state.vfsVersion]);

  // Algorithm steps
  const algorithmSteps = (() => {
    if (state.panelTab !== 'algorithm') return [];
    const path = state.activeTab;
    if (!path || !actions.vfs.exists(path)) return [];
    const file = actions.vfs.read(path);
    return file ? parseCToAlgorithmSteps(file.content) : [];
  })();

  const stepData = tutorTrace[tutorStep];

  const renderStageContent = () => {
    const co = state.compilationOutputs;
    const rawText = co[co.activeStage] || '';
    return rawText;
  };

  return (
    <section className={`terminal-panel ${state.panelCollapsed ? 'collapsed' : ''}`}>
      <div className="terminal-header">
        <div className="terminal-tabs">
          {PANEL_TABS.map(tab => (
            <button
              key={tab.id}
              className={`terminal-tab ${state.panelTab === tab.id ? 'active' : ''}`}
              onClick={() => actions.switchPanelTab(tab.id)}
            >
              <i className={`codicon ${tab.icon}`}></i> {tab.label}
              {tab.id === 'problems' && (
                <span className="badge badge-error">{totalProblems}</span>
              )}
            </button>
          ))}
        </div>
        <div className="terminal-actions">
          <button className="terminal-action-btn" title="Clear Panel Output" onClick={() => actions.clearAllLogs()}>
            <i className="codicon codicon-clear-all"></i>
          </button>
          <button className="terminal-action-btn" title="Toggle Terminal Panel (Ctrl+`)" onClick={() => actions.togglePanel()}>
            <i className={`codicon ${state.panelCollapsed ? 'codicon-chevron-up' : 'codicon-chevron-down'}`}></i>
          </button>
          <button className="terminal-action-btn" title="Close Panel" onClick={() => actions.collapsePanel()}>
            <i className="codicon codicon-close"></i>
          </button>
        </div>
      </div>

      <div className="panel-body-wrapper">
        {/* Terminal */}
        <div className={`panel-body-content ${state.panelTab === 'terminal' ? 'active' : ''}`}>
          <div className="terminal-body">
            {state.terminalLines.map((line, i) => (
              <div key={i} className={`term-line term-${line.type || 'sys'}`}>{line.text}</div>
            ))}
          </div>
        </div>

        {/* Visual Tutor */}
        <div className={`panel-body-content ${state.panelTab === 'tutor' ? 'active' : ''}`}>
          <div className="tutor-control-bar">
            <div className="tutor-nav-btn-group">
              <button className="tutor-ctrl-btn" disabled={tutorStep === 0} onClick={() => setTutorStep(0)}>
                <i className="codicon codicon-arrow-left"></i> First
              </button>
              <button className="tutor-ctrl-btn" disabled={tutorStep === 0} onClick={() => setTutorStep(Math.max(0, tutorStep - 1))}>
                <i className="codicon codicon-chevron-left"></i> Back
              </button>
              <button className="tutor-ctrl-btn primary" disabled={tutorStep >= tutorTrace.length - 1} onClick={() => setTutorStep(Math.min(tutorTrace.length - 1, tutorStep + 1))}>
                Next <i className="codicon codicon-chevron-right"></i>
              </button>
              <button className="tutor-ctrl-btn" disabled={tutorStep >= tutorTrace.length - 1} onClick={() => setTutorStep(tutorTrace.length - 1)}>
                Last <i className="codicon codicon-arrow-right"></i>
              </button>
            </div>
            <div className="tutor-slider-wrapper">
              <input type="range" className="tutor-step-slider" min="0" max={Math.max(0, tutorTrace.length - 1)} value={tutorStep} onChange={(e) => setTutorStep(parseInt(e.target.value, 10))} />
            </div>
            <span className="tutor-step-badge">Step {tutorStep + 1} of {tutorTrace.length}</span>
            <div className="tutor-line-desc">
              <i className="codicon codicon-debug-step-over"></i>
              <span>{stepData ? `Line ${stepData.lineNum}: ${stepData.desc || stepData.lineText}` : 'Ready to step through code execution.'}</span>
            </div>
          </div>
          <div style={{ flex: 1, width: '100%', minHeight: 0, overflow: 'auto', background: '#111', position: 'relative' }}>
            {stepData && (
              <div className="tutor-viewport-root">
                <div className="tutor-columns-wrapper">
                  <div className="tutor-column stack-col">
                    <div className="tutor-col-header"><i className="codicon codicon-layers"></i> STACK</div>
                    <div className="tutor-col-content">
                      {stepData.callStack.map((frame, fIdx) => {
                        const isTop = fIdx === stepData.callStack.length - 1;
                        return (
                          <div key={frame.id} className={`tutor-stack-frame ${isTop ? 'active-frame' : ''}`}>
                            <div className="tutor-frame-title">
                              <div className="tutor-frame-fn"><i className="codicon codicon-symbol-method"></i> {frame.fnName}()</div>
                              {isTop && <span className="tutor-active-badge">ACTIVE FRAME</span>}
                            </div>
                            <div className="tutor-frame-body">
                              {frame.vars.size === 0 ? (
                                <div className="tutor-empty-msg">(No local variables)</div>
                              ) : (
                                Array.from(frame.vars.entries()).map(([name, v]) => {
                                  const isPtr = v.value && typeof v.value === 'string' && v.value.startsWith('0x');
                                  const isNull = v.value === 'NULL' || v.value === 0 || v.value === '0x0';
                                  const displayVal = v.value === undefined || v.value === null ? '?' : String(v.value);
                                  return (
                                    <div key={name} className="tutor-var-row">
                                      <div className="tutor-var-info">
                                        <span className="tutor-var-name">{name}</span>
                                        <span className="tutor-var-type">{v.type || 'int'}</span>
                                      </div>
                                      <div className={`tutor-var-val-box ${isNull ? 'null-val' : isPtr ? 'ptr-val' : 'prim-val'}`}>
                                        <span>{displayVal}</span>
                                        {isPtr && !isNull && <div className="tutor-ptr-dot"></div>}
                                      </div>
                                    </div>
                                  );
                                })
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                  <div className="tutor-column heap-col">
                    <div className="tutor-col-header"><i className="codicon codicon-server"></i> HEAP</div>
                    <div className="tutor-col-content">
                      {stepData.heap.size === 0 ? (
                        <div className="tutor-empty-msg">(Heap memory is unallocated)</div>
                      ) : (
                        Array.from(stepData.heap.entries()).map(([addr, obj]) => (
                          <div key={addr} className="tutor-heap-card">
                            <div className="tutor-heap-card-header">
                              <span className="tutor-heap-addr">{addr}</span>
                              <span className="tutor-heap-type">struct Node</span>
                            </div>
                            <div className="tutor-heap-card-body">
                              {Object.entries(obj).map(([f, val]) => {
                                const isPtr = typeof val === 'string' && val.startsWith('0x');
                                const isNull = val === 'NULL' || val === 0 || val === '0x0';
                                return (
                                  <div key={f} className="tutor-heap-field-row">
                                    <span className="tutor-field-key">{f}</span>
                                    <div className={`tutor-field-val-box ${isNull ? 'null-val' : isPtr ? 'ptr-val' : 'prim-val'}`}>
                                      <span>{String(val)}</span>
                                      {isPtr && !isNull && <div className="tutor-ptr-dot"></div>}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Flowchart */}
        <div className={`panel-body-content ${state.panelTab === 'flowchart' ? 'active' : ''}`}>
          <div ref={flowchartRef} className="flowchart-container">
            <div className="dim font-11 padding-6">Click Run or Build to render visual Mermaid graph.</div>
          </div>
        </div>

        {/* Algorithm */}
        <div className={`panel-body-content ${state.panelTab === 'algorithm' ? 'active' : ''}`}>
          <div className="algorithm-box">
            {algorithmSteps.map(step => (
              <div key={step.num} className="algo-step-card">
                <div className="algo-step-header">
                  <span className="algo-step-title">{step.title}</span>
                  <span className="algo-step-num">Step {step.num}</span>
                </div>
                <div className="algo-step-desc">{step.desc}</div>
                {step.snippet && <div className="algo-code-snippet">{step.snippet}</div>}
              </div>
            ))}
          </div>
        </div>

        {/* Compilation Stages */}
        <div className={`panel-body-content ${state.panelTab === 'stages' ? 'active' : ''}`}>
          <div className="stage-tabs-nav-horizontal">
            {[
              { key: 'pp', icon: 'codicon-file-code', label: 'Preprocessed (.i)' },
              { key: 'ast', icon: 'codicon-type-hierarchy', label: 'AST Tree (.ast)' },
              { key: 'wat', icon: 'codicon-file-binary', label: 'WASM Text (.wat)' },
              { key: 'sec', icon: 'codicon-output', label: 'Binary Sections' },
            ].map(s => (
              <button
                key={s.key}
                className={`stage-nav-btn ${state.compilationOutputs.activeStage === s.key ? 'active' : ''}`}
                onClick={() => actions.setActiveStage(s.key)}
              >
                <i className={`codicon ${s.icon}`}></i> {s.label}
              </button>
            ))}
            <button className="vscode-btn margin-left-auto" title="Copy Output" onClick={() => {
              const content = state.compilationOutputs[state.compilationOutputs.activeStage];
              if (navigator.clipboard) {
                navigator.clipboard.writeText(content);
                actions.setBuildStatus('success', 'Copied stage output to clipboard');
              }
            }}>
              <i className="codicon codicon-copy"></i> Copy
            </button>
          </div>
          <div className="stage-viewer-box">
            <pre className="stage-viewer-content">{renderStageContent()}</pre>
          </div>
        </div>

        {/* Problems */}
        <div className={`panel-body-content ${state.panelTab === 'problems' ? 'active' : ''}`}>
          <div className="problems-list">
            {totalProblems === 0 ? (
              <div className="problems-empty">
                <i className="codicon codicon-check-all"></i>
                <span>No problems have been detected in the workspace so far.</span>
              </div>
            ) : (
              <>
                {state.errors.map((e, i) => {
                  const match = e.match(/(\d+):(.*)/);
                  const line = match ? parseInt(match[1], 10) : 1;
                  const msg = match ? match[2] : e;
                  return (
                    <div key={`e${i}`} className="problem-item" onClick={() => {
                      if (state.activeTab) {
                        const editor = actions.getEditor();
                        if (editor) editor.revealLineInCenter(line);
                      }
                    }}>
                      <i className="codicon codicon-error problem-icon-err"></i>
                      <span className="problem-msg">{msg}</span>
                      <span className="problem-location">{state.activeTab}:{line}</span>
                    </div>
                  );
                })}
                {state.warnings.map((w, i) => {
                  const match = w.match(/(\d+):(.*)/);
                  const line = match ? parseInt(match[1], 10) : 1;
                  const msg = match ? match[2] : w;
                  return (
                    <div key={`w${i}`} className="problem-item" onClick={() => {
                      if (state.activeTab) {
                        const editor = actions.getEditor();
                        if (editor) editor.revealLineInCenter(line);
                      }
                    }}>
                      <i className="codicon codicon-warning problem-icon-warn"></i>
                      <span className="problem-msg">{msg}</span>
                      <span className="problem-location">{state.activeTab}:{line}</span>
                    </div>
                  );
                })}
              </>
            )}
          </div>
        </div>

        {/* Output */}
        <div className={`panel-body-content ${state.panelTab === 'output' ? 'active' : ''}`}>
          <div className="terminal-body">
            {state.outputLines.map((line, i) => (
              <div key={i} className={`term-line term-${line.type || 'sys'}`}>{line.text}</div>
            ))}
          </div>
        </div>

        {/* Debug Console */}
        <div className={`panel-body-content ${state.panelTab === 'debug' ? 'active' : ''}`}>
          <div className="debug-console-wrapper">
            <div className="debug-log">
              {state.debugLines.map((line, i) => (
                <div key={i} className={`term-line term-${line.type || 'out'}`}>{line.text}</div>
              ))}
            </div>
            <div className="debug-console-input-bar">
              <span className="debug-prompt-symbol">&gt;</span>
              <input
                type="text"
                className="debug-console-input"
                placeholder="Evaluate expression or variable (e.g. sum, i)..."
                value={debugInput}
                onChange={(e) => setDebugInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && debugInput.trim()) {
                    actions.debugLog(`> ${debugInput}`);
                    setDebugInput('');
                  }
                }}
                autoComplete="off"
                spellCheck="false"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
