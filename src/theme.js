import { createTheme } from '@mui/material/styles';

export const theme = createTheme({
  palette: {
    mode: 'dark',
    primary: {
      main: '#a8c7fa',
      light: '#c2e7ff',
      dark: '#004a77',
      contrastText: '#062e6f',
    },
    secondary: {
      main: '#bdc7dc',
      light: '#d3e4fe',
      dark: '#334a60',
      contrastText: '#273142',
    },
    background: {
      default: '#111318',
      paper: '#1d2026',
    },
    surface: {
      main: '#1d2026',
      containerLow: '#191c22',
      containerLowest: '#0c0e13',
      containerHigh: '#282a31',
      containerHighest: '#33353d',
    },
    error: {
      main: '#ffb4ab',
      contrastText: '#690005',
    },
    warning: {
      main: '#f7cb45',
    },
    success: {
      main: '#6ddb8c',
    },
    text: {
      primary: '#e2e2e9',
      secondary: '#c4c6d0',
      disabled: '#8e9099',
    },
    divider: '#44474f',
  },
  shape: {
    borderRadius: 12,
  },
  typography: {
    fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    fontSize: 13,
    button: {
      textTransform: 'none',
      fontWeight: 600,
    },
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 9999,
          padding: '6px 16px',
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          borderRadius: 9999,
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundImage: 'none',
        },
      },
    },
    MuiTab: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          fontWeight: 600,
          fontSize: 12,
          minHeight: 38,
        },
      },
    },
  },
});
