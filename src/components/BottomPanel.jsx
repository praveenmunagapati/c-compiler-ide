import { useRef, useEffect, useState } from 'react';
import { useIDE } from '../hooks/useIDEStore';
import { parseCToMermaid, renderMermaid } from '../lib/flowchart';
import { parseCToAlgorithmSteps } from '../lib/algorithm';
import { simulateCProgram } from '../lib/memoryVisualizer';
import Box from '@mui/material/Box';
import Tabs from '@mui/material/Tabs';
import Tab from '@mui/material/Tab';
import Badge from '@mui/material/Badge';
import Typography from '@mui/material/Typography';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Slider from '@mui/material/Slider';
import IconButton from '@mui/material/IconButton';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';
import Stack from '@mui/material/Stack';
import TerminalIcon from '@mui/icons-material/Terminal';
import AccountTreeIcon from '@mui/icons-material/AccountTree';
import CallSplitIcon from '@mui/icons-material/CallSplit';
import FormatListNumberedIcon from '@mui/icons-material/FormatListNumbered';
import MemoryIcon from '@mui/icons-material/Memory';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import OutputIcon from '@mui/icons-material/Output';
import BugReportIcon from '@mui/icons-material/BugReport';
import ClearAllIcon from '@mui/icons-material/ClearAll';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import CloseIcon from '@mui/icons-material/Close';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import FirstPageIcon from '@mui/icons-material/FirstPage';
import LastPageIcon from '@mui/icons-material/LastPage';
import LayersIcon from '@mui/icons-material/Layers';
import DnsIcon from '@mui/icons-material/Dns';

const PANEL_TABS = [
  { id: 'terminal', icon: <TerminalIcon fontSize="small" />, label: 'TERMINAL' },
  { id: 'tutor', icon: <MemoryIcon fontSize="small" />, label: 'VISUAL TUTOR' },
  { id: 'flowchart', icon: <CallSplitIcon fontSize="small" />, label: 'FLOWCHART' },
  { id: 'algorithm', icon: <FormatListNumberedIcon fontSize="small" />, label: 'ALGORITHM' },
  { id: 'stages', icon: <AccountTreeIcon fontSize="small" />, label: 'COMPILATION STAGES' },
  { id: 'problems', icon: <ErrorOutlineIcon fontSize="small" />, label: 'PROBLEMS' },
  { id: 'output', icon: <OutputIcon fontSize="small" />, label: 'OUTPUT' },
  { id: 'debug', icon: <BugReportIcon fontSize="small" />, label: 'DEBUG CONSOLE' },
];

export default function BottomPanel() {
  const { state, actions } = useIDE();
  const flowchartRef = useRef(null);
  const [tutorStep, setTutorStep] = useState(0);
  const [tutorTrace, setTutorTrace] = useState([]);
  const [debugInput, setDebugInput] = useState('');

  const totalProblems = (state.errors?.length || 0) + (state.warnings?.length || 0);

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
    return co[co.activeStage] || '';
  };

  return (
    <Box className={`terminal-panel ${state.panelCollapsed ? 'collapsed' : ''}`} sx={{ bgcolor: 'surface.containerLow', borderTop: 1, borderColor: 'divider' }}>
      {/* Panel Header */}
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', px: 1, borderBottom: 1, borderColor: 'divider', minHeight: 40 }}>
        <Tabs
          value={state.panelTab}
          onChange={(e, val) => actions.switchPanelTab(val)}
          variant="scrollable"
          scrollButtons="auto"
          sx={{ minHeight: 40 }}
        >
          {PANEL_TABS.map(tab => (
            <Tab
              key={tab.id}
              value={tab.id}
              label={
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8 }}>
                  {tab.icon}
                  <span>{tab.label}</span>
                  {tab.id === 'problems' && totalProblems > 0 && (
                    <Badge badgeContent={totalProblems} color="error" sx={{ ml: 0.5 }} />
                  )}
                </Box>
              }
              sx={{ minHeight: 40, px: 1.5 }}
            />
          ))}
        </Tabs>

        <Stack direction="row" spacing={0.5} alignItems="center">
          <Tooltip title="Clear Output">
            <IconButton size="small" onClick={() => actions.clearAllLogs()} sx={{ color: 'text.secondary' }}>
              <ClearAllIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="Toggle Panel (Ctrl+`)">
            <IconButton size="small" onClick={() => actions.togglePanel()} sx={{ color: 'text.secondary' }}>
              {state.panelCollapsed ? <ExpandLessIcon fontSize="small" /> : <ExpandMoreIcon fontSize="small" />}
            </IconButton>
          </Tooltip>
          <Tooltip title="Close Panel">
            <IconButton size="small" onClick={() => actions.collapsePanel()} sx={{ color: 'text.secondary' }}>
              <CloseIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Stack>
      </Box>

      {/* Panel Body */}
      <Box className="panel-body-wrapper" sx={{ flex: 1, position: 'relative', overflow: 'hidden', bgcolor: 'surface.containerLowest' }}>
        {/* Terminal */}
        <Box className={`panel-body-content ${state.panelTab === 'terminal' ? 'active' : ''}`}>
          <Box className="terminal-body">
            {state.terminalLines.map((line, i) => (
              <Box key={i} className={`term-line term-${line.type || 'sys'}`}>{line.text}</Box>
            ))}
          </Box>
        </Box>

        {/* Visual Tutor */}
        <Box className={`panel-body-content ${state.panelTab === 'tutor' ? 'active' : ''}`}>
          <Box sx={{ p: 1.5, borderBottom: 1, borderColor: 'divider', display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
            <Stack direction="row" spacing={0.8}>
              <Button size="small" variant="outlined" disabled={tutorStep === 0} onClick={() => setTutorStep(0)} startIcon={<FirstPageIcon />}>First</Button>
              <Button size="small" variant="outlined" disabled={tutorStep === 0} onClick={() => setTutorStep(Math.max(0, tutorStep - 1))} startIcon={<ChevronLeftIcon />}>Back</Button>
              <Button size="small" variant="contained" color="primary" disabled={tutorStep >= tutorTrace.length - 1} onClick={() => setTutorStep(Math.min(tutorTrace.length - 1, tutorStep + 1))} endIcon={<ChevronRightIcon />}>Next</Button>
              <Button size="small" variant="outlined" disabled={tutorStep >= tutorTrace.length - 1} onClick={() => setTutorStep(tutorTrace.length - 1)} endIcon={<LastPageIcon />}>Last</Button>
            </Stack>
            <Box sx={{ flex: 1, minWidth: 120 }}>
              <Slider
                size="small"
                min={0}
                max={Math.max(0, tutorTrace.length - 1)}
                value={tutorStep}
                onChange={(e, val) => setTutorStep(val)}
                color="primary"
              />
            </Box>
            <Chip label={`Step ${tutorStep + 1} of ${tutorTrace.length}`} size="small" variant="outlined" />
            {stepData && (
              <Typography variant="caption" sx={{ width: '100%', color: 'text.secondary', display: 'block', mt: 0.5 }}>
                Line {stepData.lineNum}: {stepData.desc || stepData.lineText}
              </Typography>
            )}
          </Box>
          {stepData && (
            <Box sx={{ p: 2, display: 'flex', gap: 3 }}>
              {/* Stack Frame Column */}
              <Box sx={{ flex: 1 }}>
                <Typography variant="overline" sx={{ display: 'flex', alignItems: 'center', gap: 0.8, fontWeight: 700, color: 'primary.main', mb: 1 }}>
                  <LayersIcon fontSize="small" /> STACK
                </Typography>
                <Stack spacing={1.5}>
                  {stepData.callStack.map((frame, fIdx) => (
                    <Card key={frame.id} variant="outlined" sx={{ borderRadius: 3, bgcolor: 'surface.main', borderColor: fIdx === stepData.callStack.length - 1 ? 'primary.main' : 'divider' }}>
                      <CardContent sx={{ p: 1.5, '&:last-child': { pb: 1.5 } }}>
                        <Typography variant="subtitle2" sx={{ fontWeight: 600, color: 'text.primary', mb: 1 }}>
                          {frame.fnName}()
                        </Typography>
                        {Array.from(frame.vars.entries()).map(([name, v]) => (
                          <Box key={name} sx={{ display: 'flex', justifyContent: 'space-between', py: 0.3, fontFamily: 'monospace', fontSize: 12 }}>
                            <span style={{ color: '#a8c7fa' }}>{name} ({v.type || 'int'})</span>
                            <span style={{ color: '#6ddb8c' }}>{String(v.value)}</span>
                          </Box>
                        ))}
                      </CardContent>
                    </Card>
                  ))}
                </Stack>
              </Box>

              {/* Heap Column */}
              <Box sx={{ flex: 1 }}>
                <Typography variant="overline" sx={{ display: 'flex', alignItems: 'center', gap: 0.8, fontWeight: 700, color: 'warning.main', mb: 1 }}>
                  <DnsIcon fontSize="small" /> HEAP
                </Typography>
                <Stack spacing={1.5}>
                  {stepData.heap.size === 0 ? (
                    <Typography variant="caption" sx={{ color: 'text.disabled' }}>(Heap memory is unallocated)</Typography>
                  ) : (
                    Array.from(stepData.heap.entries()).map(([addr, obj]) => (
                      <Card key={addr} variant="outlined" sx={{ borderRadius: 3, bgcolor: 'surface.main', borderColor: 'warning.main' }}>
                        <CardContent sx={{ p: 1.5, '&:last-child': { pb: 1.5 } }}>
                          <Typography variant="subtitle2" sx={{ fontFamily: 'monospace', color: 'warning.main', fontWeight: 600, mb: 1 }}>
                            {addr} (struct Node)
                          </Typography>
                          {Object.entries(obj).map(([f, val]) => (
                            <Box key={f} sx={{ display: 'flex', justifyContent: 'space-between', py: 0.3, fontFamily: 'monospace', fontSize: 12 }}>
                              <span style={{ color: '#c4c6d0' }}>{f}</span>
                              <span style={{ color: '#f7cb45' }}>{String(val)}</span>
                            </Box>
                          ))}
                        </CardContent>
                      </Card>
                    ))
                  )}
                </Stack>
              </Box>
            </Box>
          )}
        </Box>

        {/* Flowchart */}
        <Box className={`panel-body-content ${state.panelTab === 'flowchart' ? 'active' : ''}`}>
          <Box ref={flowchartRef} className="flowchart-container" />
        </Box>

        {/* Algorithm */}
        <Box className={`panel-body-content ${state.panelTab === 'algorithm' ? 'active' : ''}`}>
          <Stack spacing={1.5} sx={{ p: 2 }}>
            {algorithmSteps.map(step => (
              <Card key={step.num} variant="outlined" sx={{ borderRadius: 3, bgcolor: 'surface.main' }}>
                <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                    <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>{step.title}</Typography>
                    <Chip label={`Step ${step.num}`} size="small" color="primary" variant="outlined" sx={{ height: 20, fontSize: 10 }} />
                  </Box>
                  <Typography variant="body2" sx={{ color: 'text.secondary', mb: 1.5, fontSize: 12.5 }}>{step.desc}</Typography>
                  {step.snippet && (
                    <Box component="pre" sx={{ m: 0, p: 1.5, borderRadius: 2, bgcolor: 'surface.containerLowest', fontFamily: 'monospace', fontSize: 11.5, color: 'text.primary' }}>
                      {step.snippet}
                    </Box>
                  )}
                </CardContent>
              </Card>
            ))}
          </Stack>
        </Box>

        {/* Compilation Stages */}
        <Box className={`panel-body-content ${state.panelTab === 'stages' ? 'active' : ''}`}>
          <Box sx={{ p: 1.5, borderBottom: 1, borderColor: 'divider', display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
            {[
              { key: 'pp', label: 'Preprocessed (.i)' },
              { key: 'ast', label: 'AST Tree (.ast)' },
              { key: 'wat', label: 'WASM Text (.wat)' },
              { key: 'sec', label: 'Binary Sections' },
            ].map(s => (
              <Chip
                key={s.key}
                label={s.label}
                color={state.compilationOutputs.activeStage === s.key ? 'primary' : 'default'}
                variant={state.compilationOutputs.activeStage === s.key ? 'filled' : 'outlined'}
                onClick={() => actions.setActiveStage(s.key)}
                sx={{ cursor: 'pointer' }}
              />
            ))}
            <Button
              size="small"
              startIcon={<ContentCopyIcon />}
              onClick={() => {
                const content = state.compilationOutputs[state.compilationOutputs.activeStage];
                if (navigator.clipboard) {
                  navigator.clipboard.writeText(content);
                  actions.setBuildStatus('success', 'Copied output');
                }
              }}
              sx={{ ml: 'auto' }}
            >
              Copy
            </Button>
          </Box>
          <Box component="pre" sx={{ m: 0, p: 2, fontFamily: 'monospace', fontSize: 12, color: 'text.secondary', whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
            {renderStageContent()}
          </Box>
        </Box>

        {/* Problems */}
        <Box className={`panel-body-content ${state.panelTab === 'problems' ? 'active' : ''}`}>
          <Box sx={{ p: 1 }}>
            {totalProblems === 0 ? (
              <Typography variant="body2" sx={{ p: 2, color: 'text.secondary' }}>
                No problems have been detected in the workspace so far.
              </Typography>
            ) : (
              <>
                {state.errors.map((e, i) => (
                  <Box key={`e${i}`} sx={{ p: 1, color: 'error.main', fontSize: 12.5, fontFamily: 'monospace' }}>
                    [Error] {e}
                  </Box>
                ))}
                {state.warnings.map((w, i) => (
                  <Box key={`w${i}`} sx={{ p: 1, color: 'warning.main', fontSize: 12.5, fontFamily: 'monospace' }}>
                    [Warning] {w}
                  </Box>
                ))}
              </>
            )}
          </Box>
        </Box>

        {/* Output */}
        <Box className={`panel-body-content ${state.panelTab === 'output' ? 'active' : ''}`}>
          <Box className="terminal-body">
            {state.outputLines.map((line, i) => (
              <Box key={i} className={`term-line term-${line.type || 'sys'}`}>{line.text}</Box>
            ))}
          </Box>
        </Box>

        {/* Debug Console */}
        <Box className={`panel-body-content ${state.panelTab === 'debug' ? 'active' : ''}`}>
          <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
            <Box sx={{ flex: 1, p: 2, overflowY: 'auto', fontFamily: 'monospace', fontSize: 12.5 }}>
              {state.debugLines.map((line, i) => (
                <Box key={i} className={`term-line term-${line.type || 'out'}`}>{line.text}</Box>
              ))}
            </Box>
            <Box sx={{ p: 1, borderTop: 1, borderColor: 'divider', bgcolor: 'surface.containerLowest' }}>
              <TextField
                fullWidth
                size="small"
                placeholder="Evaluate expression..."
                value={debugInput}
                onChange={(e) => setDebugInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && debugInput.trim()) {
                    actions.debugLog(`> ${debugInput}`);
                    setDebugInput('');
                  }
                }}
                sx={{ '& .MuiOutlinedInput-root': { borderRadius: 9999, fontFamily: 'monospace', fontSize: 12 } }}
              />
            </Box>
          </Box>
        </Box>
      </Box>
    </Box>
  );
}
