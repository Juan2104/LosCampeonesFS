import { useEffect, useState } from "react";
import {
  Typography,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Paper,
  TextField,
  CircularProgress,
  Box,
  InputAdornment,
  Divider,
  Alert,
  TablePagination,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import {
  listarStock,
  listarProximosVencer,
  listarVencidos,
} from "../../api/stockApi";

const ConsultaStock = () => {
  const [filtro, setFiltro] = useState("");
  const [stock, setStock] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [proximos, setProximos] = useState([]);
  const [vencidos, setVencidos] = useState([]);
  const [loading, setLoading] = useState(true);

  // Popups
  const [openVencidos, setOpenVencidos] = useState(false);
  const [openProximos, setOpenProximos] = useState(false);

  const cargarStock = async () => {
    try {
      setLoading(true);
      const data = await listarStock({
        descripcion: filtro,
        page: page + 1,
        limit: rowsPerPage,
      });

      const filtrado = data.stock.filter((item) => item.cantidad > 0);
      setStock(filtrado);
      setTotal(data.total);

      const dataProx = await listarProximosVencer();
      setProximos(dataProx);

      const dataVenc = await listarVencidos();
      setVencidos(dataVenc);
    } catch (error) {
      console.error("❌ Error al consultar stock", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarStock();
  }, [page, rowsPerPage]);

  const handleSearch = (e) => {
    if (e.key === "Enter") {
      setPage(0);
      cargarStock();
    }
  };

  const handleChangePage = (event, newPage) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  return (
    <Paper sx={{ padding: 3 }}>
      <Typography variant="h5" gutterBottom>
        Consulta de Stock
      </Typography>

      <Divider sx={{ my: 3 }} />

      {/* Alerta de vencidos */}
      {vencidos.length > 0 && (
        <Alert severity="error" sx={{ mb: 3 }}
          action={
            <Button color="inherit" size="small" onClick={() => setOpenVencidos(true)}>
              Ver productos
            </Button>
          }
        >
          ❌ Hay {vencidos.length} productos vencidos
        </Alert>
      )}

      {/* Alerta de próximos a vencer */}
      {proximos.length > 0 && (
        <Alert severity="warning" sx={{ mb: 3 }}
          action={
            <Button color="inherit" size="small" onClick={() => setOpenProximos(true)}>
              Ver productos
            </Button>
          }
        >
          ⚠️ Hay {proximos.length} productos que vencen en los próximos 7 días
        </Alert>
      )}

      {/* Buscador */}
      <TextField
        label="Buscar por código o descripción"
        variant="outlined"
        fullWidth
        value={filtro}
        onChange={(e) => setFiltro(e.target.value)}
        onKeyDown={handleSearch}
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <SearchIcon />
            </InputAdornment>
          ),
        }}
        sx={{ mb: 3 }}
      />

      {/* Tabla general de stock */}
      {loading ? (
        <Box display="flex" justifyContent="center" mt={4}>
          <CircularProgress />
        </Box>
      ) : (
        <Paper sx={{ overflowX: "auto" }}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Código</TableCell>
                <TableCell>Descripción</TableCell>
                <TableCell>Vencimiento</TableCell>
                <TableCell>Cantidad</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {stock.map((item, index) => (
                <TableRow key={index}>
                  <TableCell>{item.codigo}</TableCell>
                  <TableCell>{item.descripcion}</TableCell>
                  <TableCell>
                    {item.fechavencimiento
                      ? new Date(item.fechavencimiento).toLocaleDateString()
                      : "Sin vencimiento"}
                  </TableCell>
                  <TableCell>{item.cantidad}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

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

      {/* Dialog Vencidos */}
      <Dialog open={openVencidos} onClose={() => setOpenVencidos(false)} maxWidth="md" fullWidth>
        <DialogTitle>Productos Vencidos</DialogTitle>
        <DialogContent dividers>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Código</TableCell>
                <TableCell>Descripción</TableCell>
                <TableCell>Vencimiento</TableCell>
                <TableCell>Cantidad</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {vencidos.map((item, index) => (
                <TableRow key={index} sx={{ backgroundColor: "#ffe5e5" }}>
                  <TableCell>{item.codigo}</TableCell>
                  <TableCell>{item.descripcion}</TableCell>
                  <TableCell>
                    {item.fechavencimiento
                      ? new Date(item.fechavencimiento).toLocaleDateString()
                      : "Sin vencimiento"}
                  </TableCell>
                  <TableCell>{item.cantidad}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenVencidos(false)}>Cerrar</Button>
        </DialogActions>
      </Dialog>

      {/* Dialog Próximos */}
      <Dialog open={openProximos} onClose={() => setOpenProximos(false)} maxWidth="md" fullWidth>
        <DialogTitle>Productos Próximos a Vencer</DialogTitle>
        <DialogContent dividers>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Código</TableCell>
                <TableCell>Descripción</TableCell>
                <TableCell>Vencimiento</TableCell>
                <TableCell>Cantidad</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {proximos.map((item, index) => (
                <TableRow key={index} sx={{ backgroundColor: "#fff8e1" }}>
                  <TableCell>{item.codigo}</TableCell>
                  <TableCell>{item.descripcion}</TableCell>
                  <TableCell>
                    {item.fechavencimiento
                      ? new Date(item.fechavencimiento).toLocaleDateString()
                      : "Sin vencimiento"}
                  </TableCell>
                  <TableCell>{item.cantidad}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenProximos(false)}>Cerrar</Button>
        </DialogActions>
      </Dialog>
    </Paper>
  );
};

export default ConsultaStock;
