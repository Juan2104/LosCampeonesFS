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
  { label: "Transferencia / MercadoLibre", value: "mercadolibre" },
];

const VentaPage = () => {
  const [productosDisponibles, setProductosDisponibles] = useState([]);
  const [detalleVenta, setDetalleVenta] = useState([]);
  const [codigoProducto, setCodigoProducto] = useState("");
  const [fecha, setFecha] = useState(dayjs().format("YYYY-MM-DD"));
  const [pagos, setPagos] = useState([{ metodo: "efectivo", monto: 0 }]);
  const [total, setTotal] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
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
    const interval = setInterval(fetchStock, 15000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const sumaTotal = detalleVenta.reduce(
      (acc, item) => acc + item.preciototal,
      0
    );
    setTotal(sumaTotal);

    // 🔹 Actualiza pago efectivo automáticamente
    setPagos((prev) => {
      const nuevos = [...prev];
      const efectivo = nuevos.find((p) => p.metodo === "efectivo");
      if (efectivo)
        efectivo.monto =
          sumaTotal -
          nuevos
            .filter((p) => p.metodo !== "efectivo")
            .reduce((a, p) => a + (p.monto || 0), 0);
      return nuevos;
    });
  }, [detalleVenta]);

  // ---------- 🔍 Productos ----------
  const handleScanProducto = (productoParam) => {
    if (
      !Array.isArray(productosDisponibles) ||
      productosDisponibles.length === 0
    ) {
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

  const handleChangeCantidad = (productoid, nuevaCantidad) => {
    const cantidadNum = parseInt(nuevaCantidad, 10);
    if (isNaN(cantidadNum) || cantidadNum < 1) return;

    const productoStock = productosDisponibles.find(
      (p) => p.productoid === productoid
    );
    if (!productoStock) return;

    const itemActual = detalleVenta.find((i) => i.productoid === productoid);
    const stockDisponible =
      productoStock.cantidad + (itemActual?.cantidad || 0);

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

  // ---------- 💾 Confirmar ----------
  const handleConfirmar = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);

    try {
      await fetchStock();

      for (const item of detalleVenta) {
        const productoActual = productosDisponibles.find(
          (p) => p.productoid === item.productoid
        );
        if (!productoActual || productoActual.cantidad < item.cantidad) {
          showMessage(
            `⚠️ Stock insuficiente para ${item.descripcion}. Disponible: ${
              productoActual?.cantidad || 0
            }`,
            "error"
          );
          setIsSubmitting(false);
          return;
        }
      }

      const totalPagos = pagos.reduce((acc, p) => acc + (p.monto || 0), 0);
      if (Math.abs(totalPagos - total) > 0.1) {
        showMessage("⚠️ Los pagos no coinciden con el total.", "warning");
        setIsSubmitting(false);
        return;
      }

      const venta = {
        fecha,
        usuarioalta: usuario,
        detalles: detalleVenta.map((item) => ({
          productoid: item.productoid,
          cantidad: item.cantidad,
          preciounitario: item.preciounitario,
          preciototal: item.preciototal,
        })),
        pagos,
      };

      await createVenta(venta);
      showMessage("✅ Venta registrada con éxito", "success");

      // 🧹 Reset de campos
      setDetalleVenta([]);
      setPagos([{ metodo: "efectivo", monto: 0 }]);
      setTotal(0);
      setCodigoProducto("");

      // 🆕 Refrescamos el stock y devolvemos el foco con efecto visual
      await fetchStock();
      setTimeout(() => {
        if (inputRef.current) {
          inputRef.current.value = "";
          inputRef.current.focus();

          // ✨ Parpadeo verde para indicar que está listo
          inputRef.current.classList.add("blink-focus");
          setTimeout(() => {
            inputRef.current.classList.remove("blink-focus");
          }, 600);
        }
      }, 100);
    } catch (error) {
      console.error(error);
      showMessage("❌ Error al registrar venta", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  // ---------- UI ----------
  return (
    <>
      <Paper elevation={3} sx={{ p: 3, mb: 5 }}>
        <Typography variant="h5" gutterBottom>
          Nueva Venta
        </Typography>
        <Divider sx={{ my: 3 }} />

        {/* Fecha */}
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
        </Grid>

        {/* Buscador de producto */}
        <Grid container spacing={2} alignItems="center" mb={2}>
          <Grid item xs={12} sm={8}>
            <Autocomplete
              autoFocus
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
                  style={{ color: option.cantidad <= 0 ? "gray" : "inherit" }}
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
                  sx={{ minWidth: 400 }}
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

        {/* Tabla */}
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
                    <TableCell>
                      {productoOriginal?.cantidad ?? "—"}
                    </TableCell>
                    <TableCell>
                      ${Number(item.preciounitario).toFixed(2)}
                    </TableCell>
                    <TableCell>
                      ${Number(item.preciototal).toFixed(2)}
                    </TableCell>
                    <TableCell>
                      <IconButton
                        color="error"
                        onClick={() =>
                          handleEliminarLinea(item.productoid)
                        }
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

        {/* Total */}
        <Box sx={{ mb: 3 }}>
          <Typography variant="h6">
            Total: <strong>${total.toFixed(2)}</strong>
          </Typography>
        </Box>

        {/* Métodos de pago */}
        <Paper sx={{ p: 2, mb: 3 }}>
          <Typography variant="h6" gutterBottom>
            Métodos de Pago
          </Typography>

          {pagos.map((pago, index) => (
            <Grid container spacing={2} alignItems="center" key={index} mb={1}>
              <Grid item xs={5}>
                <TextField
                  label="Método"
                  select
                  fullWidth
                  value={pago.metodo}
                  onChange={(e) => {
                    const nuevos = [...pagos];
                    nuevos[index].metodo = e.target.value;
                    setPagos(nuevos);
                  }}
                >
                  {metodoPagoOpciones.map((op) => (
                    <MenuItem key={op.value} value={op.value}>
                      {op.label}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>

              <Grid item xs={5}>
                <TextField
                  label="Monto"
                  type="text"
                  fullWidth
                  value={pago.monto === 0 ? "" : pago.monto}
                  inputProps={{
                    inputMode: "decimal",
                    pattern: "[0-9]*",
                  }}
                  onChange={(e) => {
                    const valor = e.target.value.replace(/^0+(?=\d)/, "");
                    const monto = valor === "" ? 0 : Number(valor);
                    const nuevos = [...pagos];
                    nuevos[index].monto = monto;

                    const efectivo = nuevos.find(
                      (p) => p.metodo === "efectivo"
                    );
                    if (efectivo && pago.metodo !== "efectivo") {
                      const otros = nuevos.filter(
                        (p) => p.metodo !== "efectivo"
                      );
                      efectivo.monto = Math.max(
                        total -
                          otros.reduce((a, p) => a + (p.monto || 0), 0),
                        0
                      );
                    }
                    setPagos(nuevos);
                  }}
                />
              </Grid>

              <Grid item xs={2}>
                {index > 0 && (
                  <IconButton
                    color="error"
                    onClick={() =>
                      setPagos(pagos.filter((_, i) => i !== index))
                    }
                  >
                    <DeleteIcon />
                  </IconButton>
                )}
              </Grid>
            </Grid>
          ))}

          {pagos.length < 2 && (
            <Button
              variant="outlined"
              onClick={() =>
                setPagos([...pagos, { metodo: "mercadolibre", monto: 0 }])
              }
            >
              + Agregar transferencia
            </Button>
          )}
        </Paper>

        {/* Validaciones */}
        {(() => {
          const totalPagos = pagos.reduce((acc, p) => acc + (p.monto || 0), 0);
          if (totalPagos < total)
            return (
              <Typography color="warning.main">
                ⚠️ Falta asignar ${total - totalPagos}.
              </Typography>
            );
          if (totalPagos > total)
            return (
              <Typography color="error.main">
                ❌ Pagos exceden el total por ${totalPagos - total}.
              </Typography>
            );
          return null;
        })()}

        {/* Confirmar */}
        <Box display="flex" justifyContent="flex-end" alignItems="center" mt={2}>
          <Button
            variant="contained"
            color="success"
            onClick={handleConfirmar}
            disabled={
              isSubmitting ||
              detalleVenta.length === 0 ||
              Math.abs(
                pagos.reduce((acc, p) => acc + (p.monto || 0), 0) - total
              ) > 0.1
            }
          >
            {isSubmitting ? "Procesando..." : "Confirmar Venta"}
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

      {/* ✨ Efecto parpadeo */}
      <style>{`
        @keyframes blinkInput {
          0% { box-shadow: 0 0 0px rgba(0, 200, 83, 0.9); }
          50% { box-shadow: 0 0 10px rgba(0, 200, 83, 0.9); }
          100% { box-shadow: 0 0 0px rgba(0, 200, 83, 0.9); }
        }
        .blink-focus {
          animation: blinkInput 0.6s ease-in-out;
          border-radius: 4px;
        }
      `}</style>
    </>
  );
};

export default VentaPage;

