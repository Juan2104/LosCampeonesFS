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
  Alert,  Dialog, DialogTitle, DialogContent, DialogActions 
} from "@mui/material";
import DeleteIcon from "@mui/icons-material/Delete";
import PrintIcon from "@mui/icons-material/Print";
import { useState, useEffect, useRef } from "react";
import dayjs from "dayjs";
import { getStock } from "../../api/stockApi";
import { createVenta } from "../../api/ventaApi";
import { imprimirTicket } from "../../utils/ticket";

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
  const [ultimaVenta, setUltimaVenta] = useState(null);
  const inputRef = useRef(null);
  const usuario = localStorage.getItem("usuario");

  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success",
  });

  const [modalFiambre, setModalFiambre] = useState({
  open: false,
  producto: null,
  importe: "",
});

const modalFiambreInputRef = useRef(null);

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


  const handleAgregarFiambre = () => {
  const importe = Number(modalFiambre.importe);

  if (isNaN(importe) || importe <= 0) {
    showMessage("Ingresá un importe válido", "error");
    return;
  }

  const p = modalFiambre.producto;

  const nuevoItem = {
    productoid: p.productoid,
    codigo: p.codigo,
    descripcion: p.descripcion,
    cantidad: 1,
    preciounitario: importe,
    preciototal: importe,
    esbalanza: true,
  };

  setDetalleVenta((prev) => [...prev, nuevoItem]);

  setModalFiambre({
    open: false,
    producto: null,
    importe: "",
  });

  setTimeout(() => {
    inputRef.current?.focus();
  }, 100);
};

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
    const busqueda = codigoProducto.trim().toLowerCase();

    if (!busqueda) {
      showMessage("⚠️ Ingresá un código o descripción para buscar.", "warning");
      return;
    }

    producto = productosDisponibles.find(
      (p) =>
        p.codigo.toLowerCase() === busqueda ||
        p.descripcion.toLowerCase().includes(busqueda)
    );
  }

  if (!producto) {
    showMessage("❌ Producto no encontrado", "error");
    return;
  }

  /* =========================
     🧀 PRODUCTO DE BALANZA
  ========================== */
  if (producto.esbalanza) {
    setModalFiambre({
      open: true,
      producto,
      importe: "",
    });

    setTimeout(() => {
      modalFiambreInputRef.current?.focus();
    }, 100);

    return; // 🔴 IMPORTANTE: corta acá
  }

  /* =========================
     📦 PRODUCTO NORMAL
  ========================== */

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

  // 🔹 Descuenta stock SOLO para productos normales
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
const handleConfirmar = async () => {
  if (isSubmitting) return;

  if (detalleVenta.length === 0) {
    showMessage("No hay productos en la venta.", "warning");
    return;
  }

  const totalPagos = pagos.reduce((acc, p) => acc + (p.monto || 0), 0);

  if (Math.abs(totalPagos - total) > 0.1) {
    showMessage("Los pagos no coinciden con el total.", "warning");
    return;
  }

  setIsSubmitting(true);

  try {
    const usuarioLimpio = usuario.replace(/"/g, ""); // 🔥 limpiamos comillas
    const venta = {
      fecha,
      usuarioalta: usuarioLimpio,
      detalles: detalleVenta.map((item) => ({
        productoid: item.productoid,
        cantidad: item.cantidad,
        preciounitario: item.preciounitario,
        preciototal: item.preciototal,
        descripcion: item.descripcion,
        esbalanza: item.esbalanza || false,
      })),
      pagos,
    };

    const respuesta = await createVenta(venta);

    showMessage("✅ Venta registrada con éxito", "success");

    // 🖨️ Guardamos snapshot para poder imprimir el ticket.
    // Usamos la hora real del momento (no el campo "fecha" del formulario,
    // que es solo fecha sin hora y puede editarse para cargar ventas de
    // otro día).
    setUltimaVenta({
      id: respuesta?.idventa,
      fecha: new Date(),
      usuario: usuarioLimpio,
      items: detalleVenta.map((item) => ({
        cantidad: item.cantidad,
        descripcion: item.descripcion,
        preciounitario: item.preciounitario,
        preciototal: item.preciototal,
      })),
      pagos,
      total,
    });

    // Reset
    setDetalleVenta([]);
    setPagos([{ metodo: "efectivo", monto: 0 }]);
    setTotal(0);
    setCodigoProducto("");

    await fetchStock();

    setTimeout(() => {
      inputRef.current?.focus();
    }, 100);

  } catch (error) {

    const mensaje =
      error.response?.data?.message ||
      "Error al registrar venta";

    showMessage(mensaje, "error");

    // 🔥 Re-sincronizamos stock solo si falló
    await fetchStock();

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

        {ultimaVenta && (
          <Box
            sx={{
              mb: 2,
              p: 2,
              borderRadius: 1,
              bgcolor: "success.light",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 1,
            }}
          >
            <Typography>
              ✅ Venta {ultimaVenta.id ? `#${ultimaVenta.id}` : ""} registrada.
            </Typography>
            <Button
              variant="contained"
              color="success"
              startIcon={<PrintIcon />}
              onClick={() => imprimirTicket(ultimaVenta)}
            >
              Imprimir ticket
            </Button>
          </Box>
        )}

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
              getOptionDisabled={(option) =>
  !option.esbalanza && option.cantidad <= 0
}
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
  disabled={item.esbalanza}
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
  {item.esbalanza ? "—" : productoOriginal?.cantidad ?? "—"}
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
        <Dialog
  open={modalFiambre.open}
  onClose={() =>
    setModalFiambre({ open: false, producto: null, importe: "" })
  }
>
  <DialogTitle>
    Ingresar importe - {modalFiambre.producto?.descripcion}
  </DialogTitle>

  <DialogContent>
    <TextField
      fullWidth
      label="Importe"
      type="number"
      inputRef={modalFiambreInputRef}
      value={modalFiambre.importe}
      onChange={(e) =>
        setModalFiambre((prev) => ({
          ...prev,
          importe: e.target.value,
        }))
      }
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          handleAgregarFiambre();
        }
      }}
      sx={{ mt: 2 }}
    />
  </DialogContent>

  <DialogActions>
    <Button
      onClick={() =>
        setModalFiambre({ open: false, producto: null, importe: "" })
      }
    >
      Cancelar
    </Button>

    <Button variant="contained" onClick={handleAgregarFiambre}>
      Agregar
    </Button>
  </DialogActions>
</Dialog>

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

