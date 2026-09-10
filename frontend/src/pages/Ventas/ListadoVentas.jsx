import { useEffect, useState } from "react";
import { getVentas } from "../../api/ventaApi";
import {
  Typography,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Paper,
  CircularProgress,
  Box,
  Grid,
  TextField,
  Button,
  IconButton,
  TablePagination,
} from "@mui/material";
import PrintIcon from "@mui/icons-material/Print";
import { imprimirTicket } from "../../utils/ticket";

const ListadoVentas = () => {
  const [ventas, setVentas] = useState([]);
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState(0);

  // Paginación
  const [page, setPage] = useState(0); // empieza en 0 (MUI)
  const [rowsPerPage, setRowsPerPage] = useState(10);

  // Filtros
  const [fechaDesde, setFechaDesde] = useState("");
  const [fechaHasta, setFechaHasta] = useState("");
  const [filtroProducto, setFiltroProducto] = useState("");

  const cargarVentas = async () => {
    try {
      setLoading(true);
      const data = await getVentas({
        page: page + 1, // backend espera page desde 1
        limit: rowsPerPage,
        fechaDesde: fechaDesde || undefined,
        fechaHasta: fechaHasta || undefined,
        producto: filtroProducto || undefined,
      });
      setVentas(data.ventas || []);
      setTotal(data.total || 0);
    } catch (error) {
      console.error("❌ Error al cargar ventas", error);
    } finally {
      setLoading(false);
    }
  };

  // Carga inicial y cuando cambian page/rowsPerPage
  useEffect(() => {
    cargarVentas();
  }, [page, rowsPerPage]);

  const handleChangePage = (event, newPage) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const handleImprimir = (venta) => {
    const pagos =
      venta.pagos && venta.pagos.length > 0
        ? venta.pagos.map((p) => ({ metodo: p.metodo, monto: p.monto }))
        : [{ metodo: venta.metodopago, monto: venta.preciototal }];

    imprimirTicket({
      id: venta.id,
      // fechaalta tiene el timestamp real (fecha+hora) de cuando se
      // cargo la venta; "fecha" es solo la fecha contable, sin hora,
      // y puede haber sido editada manualmente.
      fecha: venta.fechaalta,
      items: venta.detalles.map((d) => ({
        cantidad: d.cantidad,
        descripcion: d.producto?.descripcion || d.descripcion,
        preciounitario: d.preciounitario,
        preciototal: d.preciototal,
      })),
      pagos,
      total: venta.preciototal,
    });
  };

  return (
    <Paper sx={{ padding: 3 }}>
      <Typography variant="h5" gutterBottom>
        Listado de Ventas
      </Typography>

      {/* Filtros */}
      <Grid container spacing={2} alignItems="center" mb={3}>
        <Grid item xs={12} sm={3}>
          <TextField
            label="Fecha Desde"
            type="date"
            fullWidth
            value={fechaDesde}
            onChange={(e) => setFechaDesde(e.target.value)}
            InputLabelProps={{ shrink: true }}
          />
        </Grid>
        <Grid item xs={12} sm={3}>
          <TextField
            label="Fecha Hasta"
            type="date"
            fullWidth
            value={fechaHasta}
            onChange={(e) => setFechaHasta(e.target.value)}
            InputLabelProps={{ shrink: true }}
          />
        </Grid>
        <Grid item xs={12} sm={4}>
          <TextField
            label="Producto (código o descripción)"
            fullWidth
            value={filtroProducto}
            onChange={(e) => setFiltroProducto(e.target.value)}
          />
        </Grid>
        <Grid item xs={12} sm={2}>
          <Button
            fullWidth
            variant="contained"
            onClick={() => {
              setPage(0); // reinicia a primera página
              cargarVentas();
            }}
            disabled={loading}
          >
            Buscar
          </Button>
        </Grid>
      </Grid>

      {loading ? (
        <Box display="flex" justifyContent="center" mt={4}>
          <CircularProgress />
        </Box>
      ) : (
        <Paper sx={{ overflowX: "auto" }}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Fecha</TableCell>
                <TableCell>Método de Pago</TableCell>
                <TableCell>Usuario</TableCell>
                <TableCell>Total</TableCell>
                <TableCell>Productos</TableCell>
                <TableCell>Acciones</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {ventas.length > 0 ? (
                ventas.map((venta) => (
                  <TableRow key={venta.id}>
                    <TableCell>{venta.fecha}</TableCell>
                    <TableCell>{venta.metodopago}</TableCell>
                    <TableCell>{venta.usuarioalta}</TableCell>
                    <TableCell>${venta.preciototal}</TableCell>
                    <TableCell>
                      {venta.detalles.map((d) => (
                        <div key={d.id}>
                          {d.cantidad} x {d.producto.descripcion}
                        </div>
                      ))}
                    </TableCell>
                    <TableCell>
                      <IconButton
                        title="Imprimir ticket"
                        onClick={() => handleImprimir(venta)}
                      >
                        <PrintIcon />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={6} align="center">
                    No se encontraron ventas con los filtros seleccionados
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>

          {/* 🔹 Paginación */}
          <TablePagination
            component="div"
            count={total}
            page={page}
            onPageChange={handleChangePage}
            rowsPerPage={rowsPerPage}
            onRowsPerPageChange={handleChangeRowsPerPage}
            rowsPerPageOptions={[10, 20, 50, 100]}
          />
        </Paper>
      )}
    </Paper>
  );
};

export default ListadoVentas;
