import { useIDE } from '../hooks/useIDEStore';
import { PRESETS } from '../lib/presets';
import AppBar from '@mui/material/AppBar';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import Tooltip from '@mui/material/Tooltip';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import CodeIcon from '@mui/icons-material/Code';
import SearchIcon from '@mui/icons-material/Search';
import BuildIcon from '@mui/icons-material/Build';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import BugReportIcon from '@mui/icons-material/BugReport';
import ViewSidebarIcon from '@mui/icons-material/ViewSidebar';
import ViewStreamIcon from '@mui/icons-material/ViewStream';
import LocalLibraryIcon from '@mui/icons-material/LocalLibrary';

export default function Titlebar({ onRun, onBuild }) {
  const { state, actions } = useIDE();

  const handlePresetChange = (e) => {
    const p = PRESETS[e.target.value];
    if (p) {
      actions.vfs.write('main.c', p[1], { language: 'c' });
      const models = actions.getModels();
      if (models['main.c']) {
        models['main.c'].setValue(p[1]);
      }
      actions.openTab('main.c');
    }
  };

  return (
    <AppBar position="static" color="inherit" elevation={0} sx={{ borderBottom: 1, borderColor: 'divider', bgcolor: 'surface.main', height: 48, justifyContent: 'center' }}>
      <Toolbar variant="dense" sx={{ justifyContent: 'space-between', px: 1.5, gap: 1 }}>
        {/* Left */}
        <Stack direction="row" spacing={1.5} alignItems="center">
          <Stack direction="row" spacing={1} alignItems="center" sx={{ px: 1.2, py: 0.4, borderRadius: 9999, bgcolor: 'rgba(168, 197, 250, 0.1)', color: 'primary.main' }}>
            <CodeIcon fontSize="small" />
            <Typography variant="subtitle2" sx={{ fontWeight: 700, letterSpacing: 0.3, fontSize: 13 }}>
              C11 IDE
            </Typography>
          </Stack>
          <Stack direction="row" spacing={0.5} sx={{ display: { xs: 'none', md: 'flex' } }}>
            {['File', 'Edit', 'View', 'Run', 'Terminal'].map(m => (
              <Button key={m} size="small" color="inherit" sx={{ fontSize: 12, fontWeight: 500, opacity: 0.8, minWidth: 'auto', px: 1 }}>
                {m}
              </Button>
            ))}
          </Stack>
        </Stack>

        {/* Center Search Bar */}
        <Box sx={{ flex: 1, display: 'flex', justifyContent: 'center', minWidth: 0, maxWidth: 440 }}>
          <Button
            fullWidth
            onClick={() => actions.openPalette('files')}
            startIcon={<SearchIcon fontSize="small" />}
            sx={{
              justify: 'flex-start',
              bgcolor: 'surface.containerHigh',
              border: 1,
              borderColor: 'divider',
              borderRadius: 9999,
              color: 'text.secondary',
              fontSize: 12.5,
              py: 0.6,
              px: 2,
              textTransform: 'none',
              '&:hover': { bgcolor: 'surface.containerHighest', borderColor: 'text.disabled', color: 'text.primary' }
            }}
          >
            <Box sx={{ flex: 1, textAlign: 'left', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              c-compiler-ide — Quick Open (Ctrl+P)
            </Box>
            <Typography component="kbd" sx={{ fontFamily: 'monospace', fontSize: 10, bgcolor: 'background.default', border: 1, borderColor: 'divider', borderRadius: 1, px: 0.8, py: 0.2, ml: 1 }}>
              Ctrl+P
            </Typography>
          </Button>
        </Box>

        {/* Right Action Buttons */}
        <Stack direction="row" spacing={1} alignItems="center">
          <Stack direction="row" spacing={0.8} alignItems="center" sx={{ display: { xs: 'none', sm: 'flex' } }}>
            <LocalLibraryIcon fontSize="small" sx={{ color: 'text.secondary' }} />
            <Select
              size="small"
              defaultValue="linkedlist"
              onChange={handlePresetChange}
              sx={{ height: 32, fontSize: 11.5, bgcolor: 'surface.containerHigh', borderRadius: 2 }}
            >
              {Object.entries(PRESETS).map(([key, [label]]) => (
                <MenuItem key={key} value={key} sx={{ fontSize: 12 }}>{label}</MenuItem>
              ))}
            </Select>
          </Stack>

          <Button
            variant="contained"
            color="secondary"
            size="small"
            startIcon={<BuildIcon fontSize="small" />}
            onClick={onBuild}
            sx={{ fontSize: 12, borderRadius: 9999, px: 1.8 }}
          >
            Build
          </Button>

          <Button
            variant="contained"
            color="primary"
            size="small"
            startIcon={<PlayArrowIcon fontSize="small" />}
            onClick={onRun}
            sx={{ fontSize: 12, borderRadius: 9999, px: 1.8 }}
          >
            Run
          </Button>

          <Button
            variant="outlined"
            color="primary"
            size="small"
            startIcon={<BugReportIcon fontSize="small" />}
            sx={{ fontSize: 12, borderRadius: 9999, px: 1.8, display: { xs: 'none', md: 'inline-flex' } }}
          >
            Debug
          </Button>

          <Tooltip title="Toggle Side Bar (Ctrl+B)">
            <IconButton size="small" onClick={() => actions.switchSidebarView(state.sidebarView)} sx={{ color: 'text.secondary' }}>
              <ViewSidebarIcon fontSize="small" />
            </IconButton>
          </Tooltip>

          <Tooltip title="Toggle Panel (Ctrl+`)">
            <IconButton size="small" onClick={() => actions.togglePanel()} sx={{ color: 'text.secondary' }}>
              <ViewStreamIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Stack>
      </Toolbar>
    </AppBar>
  );
}
