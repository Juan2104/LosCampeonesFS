import { useEffect, useRef, useState } from "react";
import {
  Paper,
  Typography,
  TextField,
  InputAdornment,
  Divider,
  Box,
  CircularProgress,
  Alert,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  Chip,
  Button,
  TablePagination,
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import * as XLSX from "xlsx";
import { getHistorialStockPorCodigo } from "../../api/stockApi";

const HistorialStock = () => {
  const [codigo, setCodigo] = useState("");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // filtros
  const [fechaDesde, setFechaDesde] = useState("");
  const [fechaHasta, setFechaHasta] = useState("");

  // paginado
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const inputRef = useRef(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleScan = async (e) => {
    if (e.key === "Enter" && codigo.trim()) {
      try {
        setLoading(true);
        setError("");
        setData(null);
        setPage(0);

        const result = await getHistorialStockPorCodigo(codigo.trim());
        setData(result);
        setCodigo("");
      } catch (err) {
        setError("❌ Producto no encontrado");
      } finally {
        setLoading(false);
        inputRef.current?.focus();
      }
    }
  };

  // =========================
  // FILTRO POR FECHA
  // =========================
  const historialFiltrado = data?.historial.filter((m) => {
    const fecha = new Date(m.fechaHora);

    if (fechaDesde && fecha < new Date(fechaDesde)) return false;
    if (fechaHasta && fecha > new Date(`${fechaHasta}T23:59:59`)) return false;

    return true;
  }) || [];

  // =========================
  // PAGINADO
  // =========================
  const historialPaginado = historialFiltrado.slice(
    page * rowsPerPage,
    page * rowsPerPage + rowsPerPage
  );

  // =========================
  // EXPORTAR EXCEL
  // =========================
  const exportarExcel = () => {
    const rows = historialFiltrado.map((m) => ({
      FechaHora: new Date(m.fechaHora).toLocaleString(),
      Tipo: m.tipo,
      Cantidad: m.cantidad,
      Stock: m.stock,
      Usuario: m.usuario,
      Referencia: m.codigoReferencia,
    }));

    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Historial");

    XLSX.writeFile(
      workbook,
      `historial_stock_${data.producto.codigo}.xlsx`
    );
  };

  const colorPorTipo = (tipo) => {
    if (tipo === "Ingreso") return "success";
    if (tipo === "Venta") return "error";
    return "info";
  };

  return (
    <Paper sx={{ p: 3 }}>
      <Typography variant="h5" gutterBottom>
        Historial de Stock
      </Typography>

      <Divider sx={{ my: 3 }} />

      {/* ESCANEO */}
      <TextField
        label="Escanear código de producto"
        fullWidth
        autoFocus
        inputRef={inputRef}
        value={codigo}
        onChange={(e) => setCodigo(e.target.value)}
        onKeyDown={handleScan}
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <SearchIcon />
            </InputAdornment>
          ),
        }}
        sx={{ mb: 2 }}
      />

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {loading && (
        <Box display="flex" justifyContent="center" mt={4}>
          <CircularProgress />
        </Box>
      )}

      {/* INFO PRODUCTO */}
      {data && (
        <>
          {/* STOCK ACTUAL GRANDE */}
          <Paper
            sx={{
              p: 2,
              mb: 3,
              textAlign: "center",
              backgroundColor: "#f5f7fa",
            }}
          >
            <Typography variant="subtitle2" color="text.secondary">
              Stock actual
            </Typography>
            <Typography
              variant="h3"
              sx={{ fontWeight: "bold", color: "primary.main" }}
            >
              {data.producto.stockActual}
            </Typography>

            <Typography variant="h6" mt={1}>
              📦 {data.producto.codigo} – {data.producto.descripcion}
            </Typography>
          </Paper>

          {/* FILTROS */}
          <Box display="flex" gap={2} mb={2}>
            <TextField
              label="Desde"
              type="date"
              value={fechaDesde}
              onChange={(e) => setFechaDesde(e.target.value)}
              InputLabelProps={{ shrink: true }}
            />
            <TextField
              label="Hasta"
              type="date"
              value={fechaHasta}
              onChange={(e) => setFechaHasta(e.target.value)}
              InputLabelProps={{ shrink: true }}
            />

            <Button
              variant="outlined"
              onClick={exportarExcel}
              disabled={historialFiltrado.length === 0}
            >
              Exportar Excel
            </Button>
          </Box>

          {/* TABLA */}
          <Paper sx={{ overflowX: "auto" }}>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Fecha y Hora</TableCell>
                  <TableCell>Tipo</TableCell>
                  <TableCell align="right">Cantidad</TableCell>
                  <TableCell align="right">Stock</TableCell>
                  <TableCell>Usuario</TableCell>
                  <TableCell>Referencia</TableCell>
                </TableRow>
              </TableHead>

              <TableBody>
                {historialPaginado.map((m, index) => (
                  <TableRow key={index}>
                    <TableCell>
                      {new Date(m.fechaHora).toLocaleString()}
                    </TableCell>

                    <TableCell>
                      <Chip
                        size="small"
                        label={m.tipo}
                        color={colorPorTipo(m.tipo)}
                      />
                    </TableCell>

                    <TableCell
                      align="right"
                      sx={{
                        color: m.cantidad > 0 ? "green" : "red",
                        fontWeight: "bold",
                      }}
                    >
                      {m.cantidad > 0 ? `+${m.cantidad}` : m.cantidad}
                    </TableCell>

                    <TableCell align="right">
                      <strong>{m.stock}</strong>
                    </TableCell>

                    <TableCell>{m.usuario}</TableCell>

                    <TableCell>{m.codigoReferencia}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            <TablePagination
              component="div"
              count={historialFiltrado.length}
              page={page}
              onPageChange={(e, p) => setPage(p)}
              rowsPerPage={rowsPerPage}
              onRowsPerPageChange={(e) => {
                setRowsPerPage(parseInt(e.target.value, 10));
                setPage(0);
              }}
              rowsPerPageOptions={[10, 20, 50, 100]}
            />
          </Paper>
        </>
      )}
    </Paper>
  );
};

export default HistorialStock;
