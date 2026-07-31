import { useIDE } from '../../hooks/useIDEStore';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Divider from '@mui/material/Divider';
import BugReportIcon from '@mui/icons-material/BugReport';
import FiberManualRecordIcon from '@mui/icons-material/FiberManualRecord';

export default function DebugView() {
  const { state, actions } = useIDE();

  return (
    <>
      <Box sx={{ px: 2, py: 1.2, borderBottom: 1, borderColor: 'divider' }}>
        <Typography variant="overline" sx={{ fontWeight: 700, letterSpacing: 1, color: 'primary.main', fontSize: 11 }}>
          RUN AND DEBUG
        </Typography>
      </Box>

      <Box sx={{ p: 2 }}>
        <Button
          fullWidth
          variant="contained"
          color="primary"
          startIcon={<BugReportIcon />}
          sx={{ borderRadius: 9999, py: 1, fontWeight: 600 }}
        >
          Start Debugging (F5)
        </Button>
      </Box>

      <Box sx={{ flex: 1, overflowY: 'auto', px: 1 }}>
        {/* Variables */}
        <Typography variant="caption" sx={{ display: 'block', px: 2, py: 0.8, fontWeight: 700, color: 'text.secondary' }}>
          VARIABLES
        </Typography>
        <Typography variant="body2" sx={{ px: 2, py: 1, color: 'text.disabled', fontSize: 11.5 }}>
          Start debugging or set breakpoints to inspect variables.
        </Typography>

        <Divider sx={{ my: 1 }} />

        {/* Call Stack */}
        <Typography variant="caption" sx={{ display: 'block', px: 2, py: 0.8, fontWeight: 700, color: 'text.secondary' }}>
          CALL STACK
        </Typography>
        <List disablePadding>
          <ListItemButton sx={{ py: 0.5, px: 2, borderRadius: 2 }}>
            <ListItemText
              primary="main() — main.c:4"
              primaryTypographyProps={{ fontSize: 12, fontFamily: 'monospace' }}
            />
          </ListItemButton>
        </List>

        <Divider sx={{ my: 1 }} />

        {/* Breakpoints */}
        <Typography variant="caption" sx={{ display: 'block', px: 2, py: 0.8, fontWeight: 700, color: 'text.secondary' }}>
          BREAKPOINTS
        </Typography>
        <List disablePadding>
          {state.breakpoints.length === 0 ? (
            <Typography variant="body2" sx={{ px: 2, py: 1, color: 'text.disabled', fontSize: 11.5 }}>
              No breakpoints set. Click the editor gutter to set breakpoints.
            </Typography>
          ) : (
            state.breakpoints.map(line => (
              <ListItemButton
                key={line}
                onClick={() => {
                  const editor = actions.getEditor();
                  if (editor) editor.revealLineInCenter(line);
                }}
                sx={{ py: 0.5, px: 2, borderRadius: 2 }}
              >
                <ListItemIcon sx={{ minWidth: 24, color: 'error.main' }}>
                  <FiberManualRecordIcon sx={{ fontSize: 12 }} />
                </ListItemIcon>
                <ListItemText
                  primary={`${state.activeTab || 'main.c'}:${line}`}
                  primaryTypographyProps={{ fontSize: 12, fontFamily: 'monospace' }}
                />
              </ListItemButton>
            ))
          )}
        </List>
      </Box>
    </>
  );
}
