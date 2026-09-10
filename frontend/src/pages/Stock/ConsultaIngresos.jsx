import React, { useEffect, useState } from "react";
import {
  Box,
  Typography,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  Paper,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  TablePagination,
} from "@mui/material";
import VisibilityIcon from "@mui/icons-material/Visibility";
import { getIngresos, getIngresoDetalle } from "../../api/stockApi";

const ConsultaIngresos = () => {
  const [ingresos, setIngresos] = useState([]);
  const [total, setTotal] = useState(0);

  // 🔍 filtros (nombres alineados con backend)
  const [proveedornombre, setProveedornombre] = useState("");
  const [fechaDesde, setFechaDesde] = useState("");
  const [fechaHasta, setFechaHasta] = useState("");

  // 📄 paginado
  const [page, setPage] = useState(0); // MUI usa base 0
  const [rowsPerPage, setRowsPerPage] = useState(10);

  // 🔎 detalle
  const [detalleActual, setDetalleActual] = useState([]);
  const [openDetalle, setOpenDetalle] = useState(false);

  // =========================
  // FETCH
  // =========================
  const fetchIngresos = async () => {
    try {
      const data = await getIngresos({
        page: page + 1,          // backend base 1
        limit: rowsPerPage,
        proveedornombre,
        fechaDesde,
        fechaHasta,
      });

      setIngresos(data.ingresos || []);
      setTotal(data.total || 0);
    } catch (error) {
      console.error("❌ Error al cargar ingresos:", error);
    }
  };

  // 🔥 EFECTO CORRECTO (todas las dependencias)
  useEffect(() => {
    fetchIngresos();
  }, [page, rowsPerPage, proveedornombre, fechaDesde, fechaHasta]);

  // =========================
  // BUSCAR
  // =========================
  const handleBuscar = () => {
    setPage(0); // el useEffect hace el fetch
  };

  // =========================
  // VER DETALLE
  // =========================
  const verDetalle = async (id) => {
    try {
      const detalle = await getIngresoDetalle(id);
      setDetalleActual(Array.isArray(detalle.detalles) ? detalle.detalles : []);
      setOpenDetalle(true);
    } catch (error) {
      console.error("❌ Error al cargar detalle:", error);
    }
  };

  return (
    <Paper
      sx={{
        maxWidth: "1200px",
        mx: "auto",
        px: 4,
        py: 5,
        borderRadius: 3,
      }}
    >
      <Typography variant="h5" gutterBottom>
        Consulta de Ingresos
      </Typography>

      {/* ================= FILTROS ================= */}
      <Box display="flex" gap={2} mb={3}>
        <TextField
          label="Buscar proveedor"
          value={proveedornombre}
          onChange={(e) => setProveedornombre(e.target.value)}
          fullWidth
        />

        <TextField
          label="Desde"
          type="date"
          InputLabelProps={{ shrink: true }}
          value={fechaDesde}
          onChange={(e) => setFechaDesde(e.target.value)}
        />

        <TextField
          label="Hasta"
          type="date"
          InputLabelProps={{ shrink: true }}
          value={fechaHasta}
          onChange={(e) => setFechaHasta(e.target.value)}
        />

        <Button variant="contained" onClick={handleBuscar}>
          Buscar
        </Button>
      </Box>

      {/* ================= TABLA ================= */}
      <Table>
        <TableHead>
          <TableRow>
            <TableCell>#</TableCell>
            <TableCell>N° Comprobante</TableCell>
            <TableCell>Orden Proveedor</TableCell>
            <TableCell>Proveedor</TableCell>
            <TableCell>Fecha</TableCell>
            <TableCell>Precio Total</TableCell>
            <TableCell>Usuario</TableCell>
            <TableCell>Detalles</TableCell>
          </TableRow>
        </TableHead>

        <TableBody>
          {ingresos.map((ing, i) => (
            <TableRow key={ing.id}>
              <TableCell>{page * rowsPerPage + i + 1}</TableCell>
              <TableCell>{ing.nrocomprobante}</TableCell>
              <TableCell>{ing.nroordenproveedor || "-"}</TableCell>
              <TableCell>{ing.proveedornombre}</TableCell>
              <TableCell>
                {new Date(ing.fechaalta).toLocaleString()}
              </TableCell>
              <TableCell>${ing.preciototal}</TableCell>
              <TableCell>{ing.usuarioalta}</TableCell>
              <TableCell>
                <IconButton onClick={() => verDetalle(ing.id)}>
                  <VisibilityIcon />
                </IconButton>
              </TableCell>
            </TableRow>
          ))}

          {ingresos.length === 0 && (
            <TableRow>
              <TableCell colSpan={8} align="center">
                No hay ingresos registrados
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>

      {/* ================= PAGINADO ================= */}
      <TablePagination
        component="div"
        count={total}
        page={page}
        onPageChange={(e, p) => setPage(p)}
        rowsPerPage={rowsPerPage}
        onRowsPerPageChange={(e) => {
          setRowsPerPage(parseInt(e.target.value, 10));
          setPage(0);
        }}
        rowsPerPageOptions={[10, 20, 50, 100]}
      />

      {/* ================= DETALLE ================= */}
      <Dialog
        open={openDetalle}
        onClose={() => setOpenDetalle(false)}
        fullWidth
        maxWidth="md"
      >
        <DialogTitle>Detalle del Ingreso</DialogTitle>

        <DialogContent>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>#</TableCell>
                <TableCell>Descripción</TableCell>
                <TableCell>Cantidad</TableCell>
                <TableCell>Vencimiento</TableCell>
              </TableRow>
            </TableHead>

            <TableBody>
              {detalleActual.map((item, i) => (
                <TableRow key={i}>
                  <TableCell>{i + 1}</TableCell>
                  <TableCell>{item.descripcion}</TableCell>
                  <TableCell>{item.cantidad}</TableCell>
                  <TableCell>
                    {item.fechavencimiento
                      ? new Date(item.fechavencimiento).toLocaleDateString()
                      : "-"}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </DialogContent>

        <DialogActions>
          <Button onClick={() => setOpenDetalle(false)}>Cerrar</Button>
        </DialogActions>
      </Dialog>
    </Paper>
  );
};

export default ConsultaIngresos;
