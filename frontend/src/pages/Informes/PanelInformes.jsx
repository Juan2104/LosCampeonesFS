import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Grid,
  Typography,
  CircularProgress,
  Box,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  ToggleButton,
  ToggleButtonGroup,
  Alert,
  Button,
  Stack,
} from '@mui/material';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import api from '../../api/axiosConfig';

// Paleta categorica validada (orden fijo, ver skill de dataviz)
const COLOR = {
  azul: '#2a78d6',
  naranja: '#eb6834',
  aqua: '#1baf7a',
  amarillo: '#eda100',
  magenta: '#e87ba4',
  verde: '#008300',
  violeta: '#4a3aa7',
  rojo: '#e34948',
  good: '#0ca30c',
  critical: '#d03b3b',
  ink: '#0b0b0b',
  inkSecundario: '#52514e',
  muted: '#898781',
  grilla: '#e1e0d9',
};

const PALETA_CATEGORICA = [
  COLOR.azul,
  COLOR.naranja,
  COLOR.aqua,
  COLOR.amarillo,
  COLOR.magenta,
  COLOR.verde,
  COLOR.violeta,
  COLOR.rojo,
];

const formatoMoneda = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  maximumFractionDigits: 0,
});

const formatoNumero = new Intl.NumberFormat('es-AR');

const StatTile = ({ label, value, delta, deltaLabel }) => {
  const deltaEsPositivo = typeof delta === 'number' && delta >= 0;
  return (
    <Paper elevation={2} sx={{ p: 2.5, height: '100%' }}>
      <Typography variant="subtitle2" sx={{ color: COLOR.inkSecundario }}>
        {label}
      </Typography>
      <Typography variant="h4" sx={{ mt: 0.5, fontWeight: 700, color: COLOR.ink }}>
        {value}
      </Typography>
      {typeof delta === 'number' && (
        <Stack direction="row" spacing={0.5} alignItems="center" sx={{ mt: 1 }}>
          {deltaEsPositivo ? (
            <ArrowUpwardIcon sx={{ fontSize: 16, color: COLOR.good }} />
          ) : (
            <ArrowDownwardIcon sx={{ fontSize: 16, color: COLOR.critical }} />
          )}
          <Typography
            variant="caption"
            sx={{ color: deltaEsPositivo ? COLOR.good : COLOR.critical, fontWeight: 600 }}
          >
            {Math.abs(delta).toFixed(1)}%
          </Typography>
          <Typography variant="caption" sx={{ color: COLOR.muted }}>
            {deltaLabel}
          </Typography>
        </Stack>
      )}
    </Paper>
  );
};

const TooltipMoneda = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <Paper elevation={3} sx={{ p: 1.5 }}>
      <Typography variant="caption" sx={{ color: COLOR.inkSecundario }}>
        {label}
      </Typography>
      {payload.map((p) => (
        <Typography key={p.dataKey} variant="body2" sx={{ fontWeight: 600, color: COLOR.ink }}>
          {formatoMoneda.format(p.value)}
        </Typography>
      ))}
    </Paper>
  );
};

const PanelInformes = () => {
  const navigate = useNavigate();
  const [dias, setDias] = useState(7);
  const [resumen, setResumen] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    const cargarResumen = async () => {
      try {
        setLoading(true);
        setError(false);
        const res = await api.get('/informes/resumen', { params: { dias } });
        setResumen(res.data);
      } catch (err) {
        console.error('Error al cargar informes:', err);
        setError(true);
      } finally {
        setLoading(false);
      }
    };

    cargarResumen();
  }, [dias]);

  if (loading) {
    return (
      <Box sx={{ display: 'flex', height: '60vh', alignItems: 'center', justifyContent: 'center' }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error || !resumen) {
    return (
      <Alert severity="error" sx={{ m: 3 }}>
        No se pudo cargar el panel de informes.
      </Alert>
    );
  }

  const { kpis, serieDiaria, porMetodoPago, topProductos, porRubro, alertas } = resumen;

  const hayAlertas = alertas.vencidos > 0 || alertas.proximosAVencer > 0 || alertas.stockBajo > 0;

  return (
    <Box sx={{ p: { xs: 2, md: 4 }, bgcolor: '#f4f6f8', minHeight: '100vh' }}>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        justifyContent="space-between"
        alignItems={{ xs: 'flex-start', sm: 'center' }}
        spacing={2}
        sx={{ mb: 3 }}
      >
        <Typography variant="h4" sx={{ fontWeight: 700, color: COLOR.ink }}>
          Panel de Informes
        </Typography>

        <ToggleButtonGroup
          value={dias}
          exclusive
          size="small"
          onChange={(_, valor) => valor && setDias(valor)}
        >
          <ToggleButton value={7}>Últimos 7 días</ToggleButton>
          <ToggleButton value={30}>Últimos 30 días</ToggleButton>
          <ToggleButton value={90}>Últimos 90 días</ToggleButton>
        </ToggleButtonGroup>
      </Stack>

      {/* Alertas rápidas de stock */}
      {hayAlertas && (
        <Paper elevation={2} sx={{ p: 2, mb: 3 }}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems="center" flexWrap="wrap">
            <Stack direction="row" spacing={1} alignItems="center" sx={{ flexGrow: 1 }}>
              <WarningAmberIcon sx={{ color: COLOR.critical }} />
              <Typography variant="body2" sx={{ color: COLOR.inkSecundario }}>
                {alertas.vencidos > 0 && `${alertas.vencidos} lote(s) vencido(s). `}
                {alertas.proximosAVencer > 0 && `${alertas.proximosAVencer} por vencer en 7 días. `}
                {alertas.stockBajo > 0 && `${alertas.stockBajo} producto(s) con stock bajo (≤3 unidades).`}
              </Typography>
            </Stack>
            <Button size="small" variant="outlined" onClick={() => navigate('/admin/consultastock')}>
              Ver stock
            </Button>
          </Stack>
        </Paper>
      )}

      {/* KPIs */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={3}>
          <StatTile
            label="Total vendido"
            value={formatoMoneda.format(kpis.montoTotal)}
            delta={kpis.variacionMontoPct}
            deltaLabel="vs período anterior"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatTile label="Cantidad de ventas" value={formatoNumero.format(kpis.cantidadVentas)} />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatTile label="Ticket promedio" value={formatoMoneda.format(kpis.ticketPromedio)} />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatTile label="Unidades vendidas" value={formatoNumero.format(kpis.unidadesVendidas)} />
        </Grid>
      </Grid>

      {/* Ventas por día */}
      <Paper elevation={2} sx={{ p: 3, mb: 3 }}>
        <Typography variant="h6" sx={{ fontWeight: 600, color: COLOR.ink, mb: 2 }}>
          Ventas por día
        </Typography>
        {serieDiaria.every((d) => d.monto === 0) ? (
          <Typography variant="body2" sx={{ color: COLOR.muted, py: 4, textAlign: 'center' }}>
            No hay ventas registradas en este período.
          </Typography>
        ) : (
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={serieDiaria} barCategoryGap={dias > 30 ? '10%' : '25%'}>
              <CartesianGrid vertical={false} stroke={COLOR.grilla} />
              <XAxis
                dataKey="fecha"
                stroke={COLOR.muted}
                tick={{ fontSize: 11 }}
                interval={dias > 30 ? Math.floor(dias / 15) : 0}
              />
              <YAxis
                stroke={COLOR.muted}
                tick={{ fontSize: 11 }}
                tickFormatter={(v) => formatoMoneda.format(v)}
                width={80}
              />
              <Tooltip content={<TooltipMoneda />} cursor={{ fill: 'rgba(42,120,214,0.06)' }} />
              <Bar dataKey="monto" fill={COLOR.azul} radius={[4, 4, 0, 0]} maxBarSize={24} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </Paper>

      <Grid container spacing={3} sx={{ mb: 3 }}>
        {/* Métodos de pago */}
        <Grid item xs={12} md={5}>
          <Paper elevation={2} sx={{ p: 3, height: '100%' }}>
            <Typography variant="h6" sx={{ fontWeight: 600, color: COLOR.ink, mb: 2 }}>
              Métodos de pago
            </Typography>
            {porMetodoPago.length === 0 ? (
              <Typography variant="body2" sx={{ color: COLOR.muted, py: 4, textAlign: 'center' }}>
                Sin pagos registrados en este período.
              </Typography>
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie
                    data={porMetodoPago}
                    dataKey="monto"
                    nameKey="metodo"
                    innerRadius={60}
                    outerRadius={90}
                    paddingAngle={2}
                    label={({ porcentaje }) => `${porcentaje.toFixed(0)}%`}
                  >
                    {porMetodoPago.map((entry, i) => (
                      <Cell key={entry.metodo} fill={PALETA_CATEGORICA[i % PALETA_CATEGORICA.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => formatoMoneda.format(value)} />
                  <Legend verticalAlign="bottom" height={36} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </Paper>
        </Grid>

        {/* Por rubro */}
        <Grid item xs={12} md={7}>
          <Paper elevation={2} sx={{ p: 3, height: '100%' }}>
            <Typography variant="h6" sx={{ fontWeight: 600, color: COLOR.ink, mb: 2 }}>
              Ventas por rubro
            </Typography>
            {porRubro.length === 0 ? (
              <Typography variant="body2" sx={{ color: COLOR.muted, py: 4, textAlign: 'center' }}>
                Sin ventas registradas en este período.
              </Typography>
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <BarChart
                  data={porRubro}
                  layout="vertical"
                  margin={{ left: 16 }}
                >
                  <CartesianGrid horizontal={false} stroke={COLOR.grilla} />
                  <XAxis
                    type="number"
                    stroke={COLOR.muted}
                    tick={{ fontSize: 11 }}
                    tickFormatter={(v) => formatoMoneda.format(v)}
                  />
                  <YAxis
                    type="category"
                    dataKey="rubro"
                    stroke={COLOR.muted}
                    tick={{ fontSize: 12 }}
                    width={110}
                  />
                  <Tooltip formatter={(value) => formatoMoneda.format(value)} cursor={{ fill: 'rgba(42,120,214,0.06)' }} />
                  <Bar dataKey="monto" radius={[0, 4, 4, 0]} maxBarSize={22}>
                    {porRubro.map((entry, i) => (
                      <Cell key={entry.rubro} fill={PALETA_CATEGORICA[i % PALETA_CATEGORICA.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </Paper>
        </Grid>
      </Grid>

      {/* Top productos */}
      <Paper elevation={2} sx={{ p: 3 }}>
        <Typography variant="h6" sx={{ fontWeight: 600, color: COLOR.ink, mb: 2 }}>
          Productos más vendidos
        </Typography>
        {topProductos.length === 0 ? (
          <Typography variant="body2" sx={{ color: COLOR.muted, py: 4, textAlign: 'center' }}>
            Sin ventas registradas en este período.
          </Typography>
        ) : (
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Código</TableCell>
                <TableCell>Descripción</TableCell>
                <TableCell align="right">Cantidad</TableCell>
                <TableCell align="right">Monto</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {topProductos.map((p) => (
                <TableRow key={p.productoid}>
                  <TableCell>{p.codigo}</TableCell>
                  <TableCell>{p.descripcion}</TableCell>
                  <TableCell align="right">{formatoNumero.format(p.cantidad)}</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 600 }}>
                    {formatoMoneda.format(p.monto)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Paper>
    </Box>
  );
};

export default PanelInformes;
