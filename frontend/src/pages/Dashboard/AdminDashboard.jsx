import {
  Box,
  Grid,
  Card,
  CardActionArea,
  CardContent,
  Typography,
  useMediaQuery,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { useNavigate } from 'react-router-dom';

import InventoryIcon from '@mui/icons-material/Inventory';
import SearchIcon from '@mui/icons-material/Search';
import PointOfSaleIcon from '@mui/icons-material/PointOfSale';
import BuildIcon from '@mui/icons-material/Build';
import BarChartIcon from '@mui/icons-material/BarChart';
import CategoryIcon from '@mui/icons-material/Category';
import PaidIcon from '@mui/icons-material/Paid'; // nuevo ícono
import ChecklistRtlIcon from '@mui/icons-material/ChecklistRtl';

const options = [
  {
    label: 'Ingreso de Stock',
    icon: <InventoryIcon sx={{ fontSize: 50, color: 'primary.main' }} />,
    path: '/admin/ingreso',
  },
  {
    label: 'Consulta de Ingresos',
    icon: <SearchIcon sx={{ fontSize: 50, color: 'secondary.main' }} />,
    path: '/admin/ingresos',
  },
  {
    label: 'Consulta de Stock',
    icon: <InventoryIcon sx={{ fontSize: 50, color: '#607d8b' }} />,
    path: '/admin/consultastock',
  },
  {
    label: 'Consulta de Ventas',
    icon: <PointOfSaleIcon sx={{ fontSize: 50, color: '#009688' }} />,
    path: '/admin/listadoventas',
  },
  {
    label: 'Productos',
    icon: <CategoryIcon sx={{ fontSize: 50, color: '#9c27b0' }} />,
    path: '/admin/productos',
  },
  {
    label: 'Ventas',
    icon: <PointOfSaleIcon sx={{ fontSize: 50, color: '#4caf50' }} />,
    path: '/admin/ventas',
  },
  {
    label: 'Ajustes',
    icon: <BuildIcon sx={{ fontSize: 50, color: '#f57c00' }} />,
    path: '/admin/ajustes',
  },
  {
    label: 'Reportes',
    icon: <BarChartIcon sx={{ fontSize: 50, color: '#2196f3' }} />,
    path: '/admin/informes',
  },
    {
    label: 'Arqueo de Caja',
    icon: <PaidIcon sx={{ fontSize: 50, color: '#ff9800' }} />,
    path: '/admin/arqueo',
  },
    {
    label: 'Listado de Arqueos',
    icon: <ChecklistRtlIcon sx={{ fontSize: 50, color: '#ff9800' }} />,
    path: '/admin/listadoarqueo',
  },
  
  {
    label: 'Historial de Stock',
    icon: <SearchIcon sx={{ fontSize: 50, color: '#607d8b' }} />,
    path: '/admin/historialstock',
  }
];

const AdminDashboard = () => {
  const navigate = useNavigate();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

  return (
    <Box
      sx={{
        px: 4,
        py: 6,
        backgroundColor: '#f3f6f9',
        minHeight: '100vh',
      }}
    >
      <Typography
        variant="h4"
        mb={6}
        fontWeight="bold"
        sx={{ textAlign: 'center', color: '#222' }}
      >
        Panel Principal
      </Typography>

      <Grid container spacing={4} justifyContent="center">
        {options.map(({ label, icon, path }) => (
          <Grid
            item
            xs={12}
            sm={6}
            md={4}
            lg={3}
            key={label}
            sx={{ display: 'flex', justifyContent: 'center' }}
          >
            <Card
              sx={{
                width: isMobile ? '100%' : 250,
                borderRadius: 3,
                transition: '0.3s',
                '&:hover': {
                  transform: 'scale(1.05)',
                  boxShadow: 6,
                },
              }}
              elevation={4}
            >
              <CardActionArea onClick={() => navigate(path)}>
                <CardContent sx={{ textAlign: 'center', py: 5 }}>
                  <Box mb={2}>{icon}</Box>
                  <Typography variant="h6" fontWeight="600">
                    {label}
                  </Typography>
                </CardContent>
              </CardActionArea>
            </Card>
          </Grid>
        ))}
      </Grid>
    </Box>
  );
};

export default AdminDashboard;
