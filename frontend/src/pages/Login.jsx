import { useState } from 'react';
import {
  TextField,
  Button,
  Typography,
  Box,
  Alert,
  Paper,
} from '@mui/material';
import { login } from '../api/authApi';

const Login = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!username || !password) {
      setError('Completa todos los campos');
      return;
    }

    try {
      setLoading(true);
      const data = await login(username, password);

      localStorage.setItem('token', data.token);
      localStorage.setItem('rol', data.rol);
      localStorage.setItem('usuario', JSON.stringify(data.username));

      window.location.href = data.rol === 'admin' ? '/admin' : '/usuario';
    } catch (err) {
      setError(err.error || 'Error inesperado');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'flex-start', // login a la izquierda
        pl: { xs: 2, sm: 6, md: 12 },
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Imagen de fondo */}
      <Box
        component="img"
        src="/Fondo.jpg"
        alt="Fondo"
        sx={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',     // ocupa ancho completo
          height: 'auto',    // mantiene proporción original
          minHeight: '100vh',// asegura cubrir pantalla
          zIndex: 0,
        }}
      />

      {/* Overlay oscuro */}
      <Box
        sx={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          bgcolor: 'rgba(0,0,0,0.3)',
          zIndex: 1,
        }}
      />

      {/* Caja de login */}
      <Paper
        elevation={4}
        sx={{
          p: 4,
          maxWidth: 400,
          width: '100%',
          borderRadius: 3,
          backgroundColor: 'rgba(255, 255, 255, 0.25)',
          backdropFilter: 'blur(10px)',
          boxShadow: '0 8px 32px rgba(0,0,0,0.2)',
          border: '1px solid rgba(255,255,255,0.3)',
          zIndex: 2,
        }}
      >
        <Typography variant="h5" align="center" gutterBottom>
          Los Campeones
        </Typography>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        <TextField
          label="Usuario"
          fullWidth
          margin="normal"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
        />
        <TextField
          label="Contraseña"
          type="password"
          fullWidth
          margin="normal"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        <Button
          variant="contained"
          fullWidth
          onClick={handleLogin}
          disabled={loading}
          sx={{ mt: 2 }}
        >
          {loading ? 'Ingresando...' : 'Ingresar'}
        </Button>
      </Paper>
    </Box>
  );
};

export default Login;
