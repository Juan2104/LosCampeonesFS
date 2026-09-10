// src/components/Navbar.jsx
import {
  AppBar,
  Toolbar,
  Typography,
  IconButton,
  Drawer,
  List,
  ListItem,
  ListItemText,
  Box,
  Button,
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import LogoutIcon from '@mui/icons-material/Logout';
import { Link, useNavigate } from 'react-router-dom';
import { useState } from 'react';

const Navbar = () => {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const navigate = useNavigate();

  const role = localStorage.getItem('rol');

  const toggleDrawer = (open) => () => setDrawerOpen(open);

  const handleLogout = () => {
    localStorage.clear();
    navigate('/');
  };

  const goToHome = () => {
    if (role === 'admin') navigate('/admin');
    else if (role === 'user') navigate('/usuario');
  };

  const adminMenu = [
    { label: 'Inicio', path: '/admin' },
    { label: 'Productos', path: '/admin/productos' },
    { label: 'Ingreso Stock', path: '/admin/ingreso' },
    { label: 'Consulta Ingresos', path: '/admin/ingresos' },
    { label: 'Consulta Stock', path: '/admin/consultastock' },
    { label: 'Ventas', path: '/admin/ventas' },
    { label: 'Listado Ventas', path: '/admin/listadoventas' },
    { label: 'Ajustes', path: '/admin/ajustes' },
    { label: 'Informes', path: '/admin/informes' },
  ];

  const userMenu = [
    { label: 'Inicio', path: '/usuario' },
    { label: 'Mis Ventas', path: '/usuario/ventas' },
  ];

  const menuItems = role === 'admin' ? adminMenu : userMenu;

  return (
    <>
      <AppBar position="static" sx={{ borderRadius: 0 }}>
        <Toolbar sx={{ justifyContent: 'space-between' }}>
          {/* Hamburguesa izquierda */}
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            <IconButton color="inherit" onClick={toggleDrawer(true)} edge="start">
              <MenuIcon />
            </IconButton>

            <Typography
              variant="h6"
              onClick={goToHome}
              sx={{
                ml: 2,
                cursor: 'pointer',
                color: 'white',
                fontWeight: 'bold',
                '&:hover': { textDecoration: 'underline' },
              }}
            >
              🇦🇷 Los Campeones
            </Typography>
          </Box>

          {/* Botón Salir con ícono */}
          <Button
            onClick={handleLogout}
            color="inherit"
            startIcon={<LogoutIcon />}
            sx={{ textTransform: 'none' }}
          >
            Salir
          </Button>
        </Toolbar>
      </AppBar>

      {/* Drawer izquierdo */}
      <Drawer anchor="left" open={drawerOpen} onClose={toggleDrawer(false)}>
        <Box sx={{ width: 250 }} role="presentation" onClick={toggleDrawer(false)}>
          <List>
            {menuItems.map((item) => (
              <ListItem button key={item.label} component={Link} to={item.path}>
                <ListItemText primary={item.label} />
              </ListItem>
            ))}
          </List>
        </Box>
      </Drawer>
    </>
  );
};

export default Navbar;
