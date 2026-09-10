import {
  Box,
  Typography,
  Paper,
  TextField,
  Autocomplete,
  MenuItem,
  Button,
  CircularProgress,
} from "@mui/material";
import { useEffect, useState } from "react";
import { getProductos } from "../../api/productoApi";
import { obtenerStockPorProducto, ajustarStock } from "../../api/stockApi";

const AjusteStock = ({ usuario = "juan" }) => {
  const [productos, setProductos] = useState([]);
  const [productoSeleccionado, setProductoSeleccionado] = useState(null);
  const [lotes, setLotes] = useState([]);
  const [loteSeleccionado, setLoteSeleccionado] = useState(null);
  const [fechavencimiento, setFechavencimiento] = useState("");
  const [cantidad, setCantidad] = useState("");
  const [observacion, setObservacion] = useState("");
  const [loading, setLoading] = useState(false);
  const [guardando, setGuardando] = useState(false);

useEffect(() => {
  const cargarProductos = async () => {
    try {
      const data = await getProductos({ limit: 10000 }); // ⚡ trae todos
      setProductos(Array.isArray(data) ? data : data.productos || []);
    } catch (error) {
      console.error("❌ Error al cargar productos:", error);
      setProductos([]);
    }
  };
  cargarProductos();
}, []);


  useEffect(() => {
    const cargarLotes = async () => {
      if (productoSeleccionado) {
        setLoading(true);
        const data = await obtenerStockPorProducto(productoSeleccionado.id);
        setLotes(data);
        setLoteSeleccionado(null);
        setFechavencimiento("");
        setLoading(false);
      } else {
        setLotes([]);
      }
    };
    cargarLotes();
  }, [productoSeleccionado]);

  const handleAjustar = async () => {
    if (!productoSeleccionado || !cantidad) {
      alert("Completá todos los campos.");
      return;
    }

    try {
      setGuardando(true);
      await ajustarStock({
        productoid: productoSeleccionado.id,
        stockid: loteSeleccionado?.id || null,
        cantidad: parseInt(cantidad),
        observacion,
        usuario,
        fechavencimiento: loteSeleccionado?.id ? null : fechavencimiento || null
      });
      alert("✅ Ajuste registrado correctamente.");
      // Reset
      setProductoSeleccionado(null);
      setLotes([]);
      setLoteSeleccionado(null);
      setFechavencimiento("");
      setCantidad("");
      setObservacion("");
    } catch (error) {
      console.error("❌ Error al ajustar stock:", error);
      alert("Error al ajustar stock.");
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Box
      sx={{
        maxWidth: "800px",
        mx: "auto",
        px: 3,
        py: 4,
        backgroundColor: "#f3f6f9",
        minHeight: "100vh",
      }}
    >
      <Paper sx={{ p: 4 }} elevation={3}>
        <Typography variant="h5" mb={3} fontWeight={600}>
          Ajuste Manual de Stock
        </Typography>

        <Autocomplete
          options={productos}
          getOptionLabel={(option) =>
            `${option.codigo_producto} - ${option.descripcion}`
          }
          value={productoSeleccionado}
          onChange={(_, value) => setProductoSeleccionado(value)}
          renderInput={(params) => (
            <TextField {...params} label="Producto" variant="outlined" fullWidth />
          )}
          sx={{ mb: 3 }}
        />

        {loading ? (
          <CircularProgress />
        ) : lotes.length > 0 ? (
          <TextField
            select
            label="Lote (por vencimiento)"
            fullWidth
            value={loteSeleccionado?.id || ""}
            onChange={(e) => {
              const lote = lotes.find((l) => l.id === parseInt(e.target.value));
              setLoteSeleccionado(lote);
            }}
            sx={{ mb: 3 }}
          >
            {lotes.map((lote) => (
              <MenuItem key={lote.id} value={lote.id}>
                {lote.fechavencimiento
                  ? new Date(lote.fechavencimiento).toLocaleDateString()
                  : "Sin vencimiento"}{" "}
                — {lote.cantidad} unidades
              </MenuItem>
            ))}
          </TextField>
        ) : (
          <TextField
            label="Fecha de vencimiento (opcional)"
            type="date"
            fullWidth
            InputLabelProps={{ shrink: true }}
            value={fechavencimiento}
            onChange={(e) => setFechavencimiento(e.target.value)}
            sx={{ mb: 3 }}
          />
        )}

        <TextField
          label="Cantidad (+ o -)"
          type="number"
          fullWidth
          value={cantidad}
          onChange={(e) => setCantidad(e.target.value)}
          sx={{ mb: 3 }}
        />

        <TextField
          label="Observación / motivo"
          fullWidth
          value={observacion}
          onChange={(e) => setObservacion(e.target.value)}
          sx={{ mb: 3 }}
        />

        <Button
          variant="contained"
          color="primary"
          fullWidth
          onClick={handleAjustar}
          disabled={guardando}
        >
          Confirmar Ajuste
        </Button>
      </Paper>
    </Box>
  );
};

export default AjusteStock;
