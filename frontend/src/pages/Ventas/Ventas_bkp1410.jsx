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
  const usuario = localStorage.getItem("usuario");

  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success",
  });

  const showMessage = (message, severity = "success") =>
    setSnackbar({ open: true, message, severity });

  // 🔁 Cargar stock
  const fetchStock = async () => {
    try {
      const data = await getStock();
      if (Array.isArray(data)) setProductosDisponibles(data);
      else if (Array.isArray(data.stock)) setProductosDisponibles(data.stock);
    } catch (error) {
      console.error("❌ Error al obtener stock:", error);
      showMessage("Error al cargar stock", "error");
    }
  };

  useEffect(() => {
    fetchStock();
    const interval = setInterval(fetchStock, 15000); // refresco cada 15s
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const sumaTotal = detalleVenta.reduce(
      (acc, item) => acc + item.preciototal,
      0
    );
    setTotal(sumaTotal);
  }, [detalleVenta]);

  // 🔍 Buscar/agregar producto
  const handleScanProducto = (productoParam) => {
    if (!Array.isArray(productosDisponibles) || productosDisponibles.length === 0) {
      showMessage("⚠️ Los productos aún no están cargados.", "warning");
      return;
    }

    let producto;
    if (productoParam && productoParam.productoid) {
      producto = productoParam;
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
      const totalDisponible = producto.cantidad + yaExiste.cantidad;
      if (yaExiste.cantidad + 1 > totalDisponible) {
        showMessage(
          `⚠️ Stock insuficiente. Disponible: ${producto.cantidad}`,
          "warning"
        );
        return;
      }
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
    setCodigoProducto("");
  };

  // 🧮 Cambio manual de cantidad con validación
  const handleChangeCantidad = (productoid, nuevaCantidad) => {
    const cantidadNum = parseInt(nuevaCantidad, 10);
    if (isNaN(cantidadNum) || cantidadNum < 1) return;

    const productoStock = productosDisponibles.find(
      (p) => p.productoid === productoid
    );
    if (!productoStock) return;

    const itemActual = detalleVenta.find((i) => i.productoid === productoid);
    const stockDisponible = productoStock.cantidad + (itemActual?.cantidad || 0);

    if (cantidadNum > stockDisponible) {
      showMessage(
        `⚠️ Stock disponible insuficiente (${productoStock.cantidad} unidades restantes)`,
        "warning"
      );
      return;
    }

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

    setProductosDisponibles((prev) =>
      prev.map((p) =>
        p.productoid === productoid
          ? { ...p, cantidad: stockDisponible - cantidadNum }
          : p
      )
    );
  };

  // ❌ Eliminar línea
  const handleEliminarLinea = (productoid) => {
    const itemAEliminar = detalleVenta.find((d) => d.productoid === productoid);
    setDetalleVenta((prev) =>
      prev.filter((item) => item.productoid !== productoid)
    );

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

  // ✅ Confirmar venta con validación final
  const handleConfirmar = async () => {
    await fetchStock();

    for (const item of detalleVenta) {
      const productoActual = productosDisponibles.find(
        (p) => p.productoid === item.productoid
      );
      if (!productoActual || productoActual.cantidad < item.cantidad) {
        showMessage(
          `⚠️ Stock insuficiente para ${item.descripcion}. Disponible: ${productoActual?.cantidad || 0}`,
          "error"
        );
        return;
      }
    }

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
      setDetalleVenta([]);
      setTotal(0);
      setCodigoProducto("");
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

      {/* Cabecera */}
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

      {/* Buscador + botón */}
      <Grid container spacing={2} alignItems="center" mb={2}>
        <Grid item xs={12} sm={8}>
          <Autocomplete
            sx={{ width: "100%" }}
            freeSolo
            clearOnBlur
            clearOnEscape
            options={productosDisponibles}
            getOptionLabel={(option) =>
              typeof option === "string"
                ? option
                : `${option.codigo} - ${option.descripcion}`
            }
            getOptionDisabled={(option) => option.cantidad <= 0}
            renderOption={(props, option) => (
              <li
                {...props}
                style={{
                  color: option.cantidad <= 0 ? "gray" : "inherit",
                }}
              >
                {option.codigo} - {option.descripcion} ({option.cantidad} disp.)
              </li>
            )}
            inputValue={codigoProducto}
            onInputChange={(e, newInputValue, reason) => {
              if (reason !== "reset") setCodigoProducto(newInputValue);
            }}
            onChange={(e, newValue) => {
              if (newValue && newValue.productoid) {
                handleScanProducto(newValue);
                setCodigoProducto("");
                inputRef.current?.focus();
              }
            }}
            renderInput={(params) => (
              <TextField
                {...params}
                inputRef={inputRef}
                label="Buscar producto (código o descripción)"
                fullWidth
                sx={{ minWidth: 400 }} // 🔥 tamaño grande como antes
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleScanProducto();
                    setCodigoProducto("");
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

      {/* Tabla de detalle */}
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

      {/* Total + Confirmar */}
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

      {/* Snackbar */}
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
