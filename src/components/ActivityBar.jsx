import { useIDE } from '../hooks/useIDEStore';
import Drawer from '@mui/material/Drawer';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Tooltip from '@mui/material/Tooltip';
import Box from '@mui/material/Box';
import FolderIcon from '@mui/icons-material/Folder';
import BugReportIcon from '@mui/icons-material/BugReport';
import SearchIcon from '@mui/icons-material/Search';
import SettingsIcon from '@mui/icons-material/Settings';

const topItems = [
  { id: 'explorer', icon: <FolderIcon />, label: 'Explorer', title: 'Explorer (Ctrl+Shift+E)' },
  { id: 'debug', icon: <BugReportIcon />, label: 'Debug', title: 'Run and Debug (Ctrl+Shift+D)' },
  { id: 'search', icon: <SearchIcon />, label: 'Search', title: 'Search (Ctrl+Shift+F)' },
];

const bottomItems = [
  { id: 'settings', icon: <SettingsIcon />, label: 'Settings', title: 'Manage Settings' },
];

export default function ActivityBar() {
  const { state, actions } = useIDE();

  return (
    <Drawer
      variant="permanent"
      sx={{
        width: 64,
        flexShrink: 0,
        '& .MuiDrawer-paper': {
          width: 64,
          boxSizing: 'border-box',
          bgcolor: 'surface.containerLow',
          borderRight: 1,
          borderColor: 'divider',
          justifyContent: 'space-between',
          py: 1,
          position: 'relative',
        },
      }}
    >
      {/* Top Section */}
      <List disablePadding sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0.5 }}>
        {topItems.map(item => {
          const isActive = state.sidebarView === item.id && !state.sidebarCollapsed;
          return (
            <Tooltip key={item.id} title={item.title} placement="right">
              <ListItemButton
                onClick={() => actions.switchSidebarView(item.id)}
                sx={{
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: 3,
                  py: 1,
                  px: 0.5,
                  minWidth: 56,
                  color: isActive ? 'primary.main' : 'text.secondary',
                  '&:hover': { bgcolor: 'rgba(255, 255, 255, 0.06)' },
                }}
              >
                <ListItemIcon
                  sx={{
                    minWidth: 'auto',
                    justifyContent: 'center',
                    alignItems: 'center',
                    width: 44,
                    height: 28,
                    borderRadius: 9999,
                    bgcolor: isActive ? 'secondary.dark' : 'transparent',
                    color: isActive ? 'secondary.contrastText' : 'inherit',
                    mb: 0.5,
                  }}
                >
                  {item.icon}
                </ListItemIcon>
                <ListItemText
                  primary={item.label}
                  primaryTypographyProps={{ fontSize: 10, fontWeight: 500, textAlign: 'center' }}
                />
              </ListItemButton>
            </Tooltip>
          );
        })}
      </List>

      {/* Bottom Section */}
      <List disablePadding sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        {bottomItems.map(item => {
          const isActive = state.sidebarView === item.id && !state.sidebarCollapsed;
          return (
            <Tooltip key={item.id} title={item.title} placement="right">
              <ListItemButton
                onClick={() => actions.switchSidebarView(item.id)}
                sx={{
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: 3,
                  py: 1,
                  px: 0.5,
                  minWidth: 56,
                  color: isActive ? 'primary.main' : 'text.secondary',
                  '&:hover': { bgcolor: 'rgba(255, 255, 255, 0.06)' },
                }}
              >
                <ListItemIcon
                  sx={{
                    minWidth: 'auto',
                    justifyContent: 'center',
                    alignItems: 'center',
                    width: 44,
                    height: 28,
                    borderRadius: 9999,
                    bgcolor: isActive ? 'secondary.dark' : 'transparent',
                    color: isActive ? 'secondary.contrastText' : 'inherit',
                    mb: 0.5,
                  }}
                >
                  {item.icon}
                </ListItemIcon>
                <ListItemText
                  primary={item.label}
                  primaryTypographyProps={{ fontSize: 10, fontWeight: 500, textAlign: 'center' }}
                />
              </ListItemButton>
            </Tooltip>
          );
        })}
      </List>
    </Drawer>
  );
}
