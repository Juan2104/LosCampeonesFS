import {
  Box,
  TextField,
  Typography,
  Button,
  MenuItem,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Paper,
  Grid,
  Divider,
  Autocomplete,
  IconButton,
  Snackbar,
  Alert,
} from "@mui/material";
import DeleteIcon from "@mui/icons-material/Delete";
import { useState, useEffect, useRef } from "react";
import dayjs from "dayjs";
import { getStock } from "../../api/stockApi";
import { createVenta } from "../../api/ventaApi";

const metodoPagoOpciones = [
  { label: "Efectivo", value: "efectivo" },
  { label: "MercadoLibre", value: "mercadolibre" },
];

const VentaPage = () => {
  const [productosDisponibles, setProductosDisponibles] = useState([]);
  const [detalleVenta, setDetalleVenta] = useState([]);
  const [codigoProducto, setCodigoProducto] = useState("");
  const [fecha, setFecha] = useState(dayjs().format("YYYY-MM-DD"));
  const [metodopago, setMetodoPago] = useState("efectivo");
  const [total, setTotal] = useState(0);
  const inputRef = useRef(null);

  const usuario = localStorage.getItem('usuario');

  // Snackbar state
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success",
  });

  const fetchStock = async () => {
    const data = await getStock();
    setProductosDisponibles(data);
  };

  useEffect(() => {
    fetchStock();
    console.log("Usuario", usuario)
  }, []);

  useEffect(() => {
    const sumaTotal = detalleVenta.reduce(
      (acc, item) => acc + item.preciototal,
      0
    );
    setTotal(sumaTotal);
  }, [detalleVenta]);

  const showMessage = (message, severity = "success") => {
    setSnackbar({ open: true, message, severity });
  };

  const handleScanProducto = (productoParam) => {
    if (!Array.isArray(productosDisponibles)) {
      showMessage("⚠️ Los productos aún no están cargados.", "warning");
      return;
    }

    let producto;
    if (productoParam && productoParam.productoid) {
      producto = productoParam; // viene desde Autocomplete
    } else {
      producto = productosDisponibles.find(
        (p) =>
          p.codigo.toLowerCase() === codigoProducto.toLowerCase() ||
          p.descripcion.toLowerCase().includes(codigoProducto.toLowerCase())
      );
    }

    if (!producto) {
      showMessage("❌ Producto no encontrado", "error");
      return;
    }

    if (producto.cantidad <= 0) {
      showMessage("❌ No hay stock disponible para este producto", "error");
      return;
    }

    const yaExiste = detalleVenta.find(
      (p) => p.productoid === producto.productoid
    );

    let nuevaListaDetalle;
    if (yaExiste) {
      nuevaListaDetalle = detalleVenta.map((item) =>
        item.productoid === producto.productoid
          ? {
              ...item,
              cantidad: item.cantidad + 1,
              preciototal: (item.cantidad + 1) * item.preciounitario,
            }
          : item
      );
    } else {
      nuevaListaDetalle = [
        ...detalleVenta,
        {
          productoid: producto.productoid,
          codigo: producto.codigo,
          descripcion: producto.descripcion,
          cantidad: 1,
          preciounitario: Number(producto.precio),
          preciototal: Number(producto.precio),
        },
      ];
    }

    // actualizar stock local
    setProductosDisponibles((prev) =>
      prev.map((p) =>
        p.productoid === producto.productoid
          ? { ...p, cantidad: p.cantidad - 1 }
          : p
      )
    );

    setDetalleVenta(nuevaListaDetalle);
    setCodigoProducto(""); // limpiar input
  };

  const handleChangeCantidad = (productoid, nuevaCantidad) => {
    const cantidadNum = parseInt(nuevaCantidad, 10);
    if (isNaN(cantidadNum) || cantidadNum < 1) return;

    setDetalleVenta((prev) =>
      prev.map((item) =>
        item.productoid === productoid
          ? {
              ...item,
              cantidad: cantidadNum,
              preciototal: cantidadNum * item.preciounitario,
            }
          : item
      )
    );
  };

  const handleEliminarLinea = (productoid) => {
    const itemAEliminar = detalleVenta.find((d) => d.productoid === productoid);

    setDetalleVenta((prev) =>
      prev.filter((item) => item.productoid !== productoid)
    );

    // devolver stock al inventario local
    if (itemAEliminar) {
      setProductosDisponibles((prev) =>
        prev.map((p) =>
          p.productoid === productoid
            ? { ...p, cantidad: p.cantidad + itemAEliminar.cantidad }
            : p
        )
      );
    }
  };

  const handleConfirmar = async () => {
    const venta = {
      fecha,
      metodopago,
      usuarioalta: usuario,
      detalles: detalleVenta.map((item) => ({
        productoid: item.productoid,
        cantidad: item.cantidad,
        preciounitario: item.preciounitario,
        preciototal: item.preciototal,
      })),
    };

    try {
      await createVenta(venta);
      showMessage("✅ Venta registrada con éxito", "success");

      // limpiar
      setDetalleVenta([]);
      setTotal(0);
      setCodigoProducto("");

      // volver a cargar stock actualizado
      await fetchStock();
    } catch (error) {
      console.error(error);
      showMessage("❌ Error al registrar venta", "error");
    }
  };

  return (
    <Paper elevation={3} sx={{ p: 3, mb: 5 }}>
      <Typography variant="h5" gutterBottom>
        Nueva Venta
      </Typography>
      <Divider sx={{ my: 3 }} />

      <Grid container spacing={2} mb={3}>
        <Grid item xs={12} sm={4}>
          <TextField
            label="Fecha"
            type="date"
            fullWidth
            value={fecha}
            onChange={(e) => setFecha(e.target.value)}
          />
        </Grid>
        <Grid item xs={12} sm={4}>
          <TextField
            label="Método de pago"
            select
            fullWidth
            value={metodopago}
            onChange={(e) => setMetodoPago(e.target.value)}
          >
            {metodoPagoOpciones.map((op) => (
              <MenuItem key={op.value} value={op.value}>
                {op.label}
              </MenuItem>
            ))}
          </TextField>
        </Grid>
      </Grid>

      <Grid container spacing={2} alignItems="center" mb={2}>
        <Grid item xs={12} sm={8}>
        <Autocomplete
  sx={{ width: "100%" }}
  freeSolo
  clearOnBlur   // 🔥 limpia cuando pierde el foco
  clearOnEscape // 🔥 limpia si presionás Esc
  options={productosDisponibles}
  getOptionLabel={(option) =>
    typeof option === "string"
      ? option
      : `${option.codigo} - ${option.descripcion}`
  }
  inputValue={codigoProducto}
  onInputChange={(e, newInputValue, reason) => {
    // Evita que MUI vuelva a setear el mismo valor al hacer Enter
    if (reason !== "reset") {
      setCodigoProducto(newInputValue);
    }
  }}
  onChange={(e, newValue) => {
    if (newValue && newValue.productoid) {
      handleScanProducto(newValue);
      setCodigoProducto(""); // limpiar SIEMPRE
      inputRef.current?.focus();
    }
  }}
  renderInput={(params) => (
    <TextField
      {...params}
      inputRef={inputRef}
      label="Buscar producto (código o descripción)"
      fullWidth
      sx={{ minWidth: 400 }}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          handleScanProducto();
          setCodigoProducto("");   // limpiar
          inputRef.current?.focus();
        }
      }}
    />
  )}
/>


        </Grid>
        <Grid item xs={12} sm={2}>
          <Button
            fullWidth
            variant="contained"
            onClick={() => handleScanProducto()}
          >
            Agregar
          </Button>
        </Grid>
      </Grid>

      <Paper sx={{ mb: 3 }}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Código</TableCell>
              <TableCell>Descripción</TableCell>
              <TableCell>Cantidad</TableCell>
              <TableCell>Stock Restante</TableCell>
              <TableCell>Precio Unitario</TableCell>
              <TableCell>Total</TableCell>
              <TableCell>Acciones</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {detalleVenta.map((item, index) => {
              const productoOriginal = productosDisponibles.find(
                (p) => p.productoid === item.productoid
              );
              return (
                <TableRow key={index}>
                  <TableCell>{item.codigo}</TableCell>
                  <TableCell>{item.descripcion}</TableCell>
                  <TableCell>
                    <TextField
                      type="number"
                      value={item.cantidad}
                      onChange={(e) =>
                        handleChangeCantidad(item.productoid, e.target.value)
                      }
                      inputProps={{
                        min: 1,
                        style: { width: "70px", textAlign: "center" },
                      }}
                    />
                  </TableCell>
                  <TableCell>{productoOriginal?.cantidad ?? "—"}</TableCell>
                  <TableCell>
                    ${Number(item.preciounitario).toFixed(2)}
                  </TableCell>
                  <TableCell>${Number(item.preciototal).toFixed(2)}</TableCell>
                  <TableCell>
                    <IconButton
                      color="error"
                      onClick={() => handleEliminarLinea(item.productoid)}
                    >
                      <DeleteIcon />
                    </IconButton>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </Paper>

      <Box display="flex" justifyContent="space-between" alignItems="center">
        <Typography variant="h6">
          Total: <strong>${total.toFixed(2)}</strong>
        </Typography>
        <Button
          variant="contained"
          color="success"
          onClick={handleConfirmar}
          disabled={detalleVenta.length === 0}
        >
          Confirmar Venta
        </Button>
      </Box>

      {/* Snackbar moderno */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={3000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert
          onClose={() => setSnackbar({ ...snackbar, open: false })}
          severity={snackbar.severity}
          variant="filled"
          sx={{ width: "100%" }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Paper>
  );
};

export default VentaPage;
