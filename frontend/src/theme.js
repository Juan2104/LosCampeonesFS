import { createTheme } from '@mui/material/styles';

const theme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: '#0A192F', // Azul oscuro
    },
    secondary: {
      main: '#64FFDA', // Celeste vibrante
    },
    background: {
      default: '#F5F7FA', // Fondo claro
      paper: '#FFFFFF',
    },
    text: {
      primary: '#1C1C1C',
      secondary: '#555555',
    },
  },
  typography: {
    fontFamily: ['"Montserrat"', '"Roboto"', 'sans-serif'].join(','),
    h4: {
      fontWeight: 600,
    },
    h6: {
      fontWeight: 500,
    },
    button: {
      fontWeight: 600,
      textTransform: 'none',
    },
  },
  shape: {
    borderRadius: 10,
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          padding: '10px 20px',
          boxShadow: 'none',
          '&:hover': {
            boxShadow: '0px 4px 12px rgba(0, 0, 0, 0.1)',
          },
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
        },
      },
    },
    MuiAppBar: {
      styleOverrides: {
        root: {
          backgroundColor: '#0A192F',
        },
      },
    },
  },
});

export default theme;
