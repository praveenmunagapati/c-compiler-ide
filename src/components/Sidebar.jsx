import { useIDE } from '../hooks/useIDEStore';
import Paper from '@mui/material/Paper';
import Box from '@mui/material/Box';
import ExplorerView from './sidebar/ExplorerView';
import SearchView from './sidebar/SearchView';
import DebugView from './sidebar/DebugView';
import SettingsView from './sidebar/SettingsView';

export default function Sidebar() {
  const { state } = useIDE();

  return (
    <Paper
      square
      elevation={0}
      sx={{
        width: state.sidebarCollapsed ? 0 : 270,
        minWidth: state.sidebarCollapsed ? 0 : 200,
        maxWidth: 500,
        bgcolor: 'surface.containerLow',
        borderRight: state.sidebarCollapsed ? 0 : 1,
        borderColor: 'divider',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        transition: (theme) => theme.transitions.create(['width', 'min-width'], { duration: 200 }),
      }}
    >
      <Box sx={{ display: state.sidebarView === 'explorer' ? 'flex' : 'none', flexDirection: 'column', height: '100%' }}>
        <ExplorerView />
      </Box>
      <Box sx={{ display: state.sidebarView === 'search' ? 'flex' : 'none', flexDirection: 'column', height: '100%' }}>
        <SearchView />
      </Box>
      <Box sx={{ display: state.sidebarView === 'debug' ? 'flex' : 'none', flexDirection: 'column', height: '100%' }}>
        <DebugView />
      </Box>
      <Box sx={{ display: state.sidebarView === 'settings' ? 'flex' : 'none', flexDirection: 'column', height: '100%' }}>
        <SettingsView />
      </Box>
    </Paper>
  );
}
