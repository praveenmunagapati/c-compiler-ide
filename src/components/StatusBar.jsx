import { useEffect, useState } from 'react';
import { useIDE } from '../hooks/useIDEStore';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Chip from '@mui/material/Chip';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ErrorIcon from '@mui/icons-material/Error';
import CodeIcon from '@mui/icons-material/Code';

export default function StatusBar() {
  const { state, actions } = useIDE();
  const [cursorPos, setCursorPos] = useState({ line: 1, col: 1 });

  useEffect(() => {
    const interval = setInterval(() => {
      const editor = actions.getEditor();
      if (editor) {
        const pos = editor.getPosition();
        if (pos) setCursorPos({ line: pos.lineNumber, col: pos.column });
      }
    }, 300);
    return () => clearInterval(interval);
  }, [actions]);

  const activeFile = state.activeTab ? actions.vfs.read(state.activeTab) : null;
  const lang = (activeFile?.language || 'plaintext').toUpperCase();

  return (
    <Paper
      square
      elevation={0}
      sx={{
        height: 28,
        minHeight: 28,
        px: 1.5,
        bgcolor: 'surface.main',
        borderTop: 1,
        borderColor: 'divider',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        fontSize: 11,
        color: 'text.secondary',
        zIndex: 50,
      }}
    >
      <Stack direction="row" spacing={1.5} alignItems="center">
        <Chip label="C11 WASM" size="small" color="primary" sx={{ height: 20, fontSize: 10.5, fontWeight: 700 }} />
        <Typography
          variant="caption"
          onClick={() => actions.switchPanelTab('problems')}
          sx={{ cursor: 'pointer', '&:hover': { color: 'text.primary' }, fontSize: 11 }}
        >
          Errors: {state.errors?.length || 0} | Warnings: {state.warnings?.length || 0}
        </Typography>
        <Stack direction="row" spacing={0.5} alignItems="center" color={state.buildStatus.type === 'success' ? 'success.main' : 'error.main'}>
          {state.buildStatus.type === 'success' ? <CheckCircleIcon sx={{ fontSize: 13 }} /> : <ErrorIcon sx={{ fontSize: 13 }} />}
          <Typography variant="caption" sx={{ fontSize: 11, fontWeight: 500 }}>{state.buildStatus.text}</Typography>
        </Stack>
      </Stack>

      <Stack direction="row" spacing={2} alignItems="center">
        <Typography variant="caption" sx={{ fontSize: 11 }}>Ln {cursorPos.line}, Col {cursorPos.col}</Typography>
        <Typography variant="caption" sx={{ fontSize: 11, display: { xs: 'none', sm: 'inline' } }}>Spaces: {state.settings.tabSize}</Typography>
        <Typography variant="caption" sx={{ fontSize: 11, display: { xs: 'none', sm: 'inline' } }}>UTF-8</Typography>
        <Stack direction="row" spacing={0.5} alignItems="center">
          <CodeIcon sx={{ fontSize: 13 }} />
          <Typography variant="caption" sx={{ fontSize: 11, fontWeight: 600 }}>{lang}</Typography>
        </Stack>
      </Stack>
    </Paper>
  );
}
