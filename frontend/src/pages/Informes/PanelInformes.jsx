import React, { useEffect, useState } from 'react';
import {
  Grid,
  Card,
  CardContent,
  Typography,
  CircularProgress,
  Box,
  Paper
} from '@mui/material';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer
} from 'recharts';
import { FaBox, FaCashRegister, FaClipboardList, FaLayerGroup } from 'react-icons/fa';
import api from '../../api/axiosConfig';

const PanelInformes = () => {
  const [resumen, setResumen] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const cargarResumen = async () => {
      try {
        const res = await api.get('/informes/resumen');
        setResumen(res.data);
      } catch (error) {
        console.error('Error al cargar informes:', error);
      } finally {
        setLoading(false);
      }
    };

    cargarResumen();
  }, []);

  if (loading) {
    return (
      <Box
        sx={{
          display: 'flex',
          height: '100vh',
          alignItems: 'center',
          justifyContent: 'center',
          bgcolor: '#f4f6f8'
        }}
      >
        <CircularProgress />
      </Box>
    );
  }

  const indicadores = [
    {
      titulo: 'Ingresos',
      valor: resumen.ingresos,
      icono: <FaClipboardList size={24} />,
      color: '#4caf50'
    },
    {
      titulo: 'Ventas',
      valor: resumen.ventas,
      icono: <FaCashRegister size={24} />,
      color: '#2196f3'
    },
    {
      titulo: 'Ajustes',
      valor: resumen.ajustes,
      icono: <FaBox size={24} />,
      color: '#ff9800'
    },
    {
      titulo: 'Stock Total',
      valor: resumen.stock,
      icono: <FaLayerGroup size={24} />,
      color: '#9c27b0'
    }
  ];

  return (
    <Box sx={{ p: 4, bgcolor: '#f4f6f8', minHeight: '100vh' }}>
      <Typography variant="h4" gutterBottom sx={{ fontWeight: 'bold', color: '#333' }}>
        Panel de Informes
      </Typography>

      <Grid container spacing={3} sx={{ mb: 4 }}>
        {indicadores.map(({ titulo, valor, icono, color }) => (
          <Grid item xs={12} sm={6} md={3} key={titulo}>
            <Paper elevation={3} sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 1 }}>
              <Typography variant="subtitle2" sx={{ color: '#666' }}>
                {titulo}
              </Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Box sx={{ color }}>{icono}</Box>
                <Typography variant="h5" sx={{ color: '#000' }}>
                  {valor}
                </Typography>
              </Box>
            </Paper>
          </Grid>
        ))}
      </Grid>

      <Paper elevation={3} sx={{ p: 3 }}>
        <Typography variant="h6" gutterBottom sx={{ color: '#333', fontWeight: 'bold' }}>
          Movimientos últimos 7 días
        </Typography>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={resumen.movimientos}>
            <XAxis dataKey="fecha" stroke="#888" />
            <YAxis stroke="#888" />
            <Tooltip />
            <Bar dataKey="ingresos" fill="#4caf50" />
            <Bar dataKey="ventas" fill="#2196f3" />
          </BarChart>
        </ResponsiveContainer>
      </Paper>
    </Box>
  );
};

export default PanelInformes;
