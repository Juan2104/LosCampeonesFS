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
  const [productoSeleccionado, setProductoSeleccionado] = useState(null);
  const modalFiambreInputRef = useRef(null);

  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success",
  });

  const showMessage = (msg, sev = "success") =>
    setSnackbar({ open: true, message: msg, severity: sev });

  /* ---------------- MODAL FIAMBRE ---------------- */
  const [modalFiambre, setModalFiambre] = useState({
    open: false,
    producto: null,
    importe: "",
  });

  const handleAgregarFiambre = () => {
    const importe = Number(modalFiambre.importe);
    if (isNaN(importe) || importe <= 0) {
      showMessage("Ingresá un importe válido", "error");
      return;
    }

    const p = modalFiambre.producto;

    setDetalleVenta((prev) => [
      ...prev,
      {
        productoid: p.productoid,
        codigo: p.codigo,
        descripcion: p.descripcion,
        cantidad: 1,
        preciounitario: importe,
        preciototal: importe,
        esbalanza: true,
      },
    ]);

    setModalFiambre({ open: false, producto: null, importe: "" });
    setTimeout(() => inputRef.current?.focus(), 100);
  };

  /* ---------------- STOCK ---------------- */
  const fetchStock = async () => {
    const data = await getStock();
    if (Array.isArray(data)) setProductosDisponibles(data);
    else if (Array.isArray(data.stock)) setProductosDisponibles(data.stock);
  };

  useEffect(() => {
    fetchStock();
  }, []);

  /* ---------------- TOTAL + EFECTIVO AUTO ---------------- */
  useEffect(() => {
    const suma = detalleVenta.reduce((a, i) => a + i.preciototal, 0);
    setTotal(suma);

    setPagos((prev) => {
      const nuevos = [...prev];
      const efectivo = nuevos.find((p) => p.metodo === "efectivo");

      if (efectivo) {
        efectivo.monto =
          suma -
          nuevos
            .filter((p) => p.metodo !== "efectivo")
            .reduce((a, p) => a + (p.monto || 0), 0);
      }
      return nuevos;
    });
  }, [detalleVenta, pagos.length]);

  /* ---------------- BUSCAR PRODUCTO ---------------- */
  const handleScanProducto = (productoParam) => {
    const producto =
      productoParam?.productoid
        ? productoParam
        : productosDisponibles.find(
            (p) =>
              p.codigo.toLowerCase() === codigoProducto.toLowerCase() ||
              p.descripcion.toLowerCase().includes(codigoProducto.toLowerCase())
          );

    if (!producto) return showMessage("Producto no encontrado", "error");

    if (producto.esbalanza) {
      setModalFiambre({ open: true, producto, importe: "" });
      return;
    }

    if (producto.cantidad <= 0)
      return showMessage("Sin stock disponible", "error");

    const existe = detalleVenta.find(
      (i) => i.productoid === producto.productoid
    );

    const nuevaLista = existe
      ? detalleVenta.map((i) =>
          i.productoid === producto.productoid
            ? {
                ...i,
                cantidad: i.cantidad + 1,
                preciototal: (i.cantidad + 1) * i.preciounitario,
              }
            : i
        )
      : [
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

    setProductosDisponibles((prev) =>
      prev.map((p) =>
        p.productoid === producto.productoid
          ? { ...p, cantidad: p.cantidad - 1 }
          : p
      )
    );

    setDetalleVenta(nuevaLista);
    setCodigoProducto("");
  };

  /* ---------------- CONFIRMAR ---------------- */
  const totalPagos = pagos.reduce((a, p) => a + Number(p.monto || 0), 0);

  const handleConfirmar = async () => {
    if (detalleVenta.length === 0)
      return showMessage("No hay productos", "warning");

    if (totalPagos !== total)
      return showMessage("Los pagos no coinciden con el total", "error");

    if (isSubmitting) return;
    setIsSubmitting(true);

    try {
      await createVenta({
        fecha,
        usuarioalta: usuario,
        detalles: detalleVenta,
        pagos,
      });

      showMessage("Venta registrada con éxito");
      setDetalleVenta([]);
      setPagos([{ metodo: "efectivo", monto: 0 }]);
      setTotal(0);
      fetchStock();
      inputRef.current?.focus();
    } catch (e) {
      showMessage("Error al registrar venta", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  /* ================= UI ================= */
  return (
    <>
      <Paper elevation={3} sx={{ p: 3 }}>
        <Typography variant="h5">Nueva Venta</Typography>
        <Divider sx={{ my: 3 }} />

        <TextField
          type="date"
          label="Fecha"
          value={fecha}
          onChange={(e) => setFecha(e.target.value)}
          sx={{ mb: 3 }}
        />

        {/* ---------- AUTOCOMPLETE ---------- */}
        <Autocomplete
          sx={{ width: 400, mb: 3 }}
          freeSolo
          options={productosDisponibles}
          value={productoSeleccionado}
          inputValue={codigoProducto}
          onInputChange={(e, v) => setCodigoProducto(v)}
          onChange={(e, v) => {
            if (v) handleScanProducto(v);
            setProductoSeleccionado(null);
            setCodigoProducto("");
          }}
          getOptionLabel={(o) =>
            typeof o === "string" ? o : `${o.codigo} - ${o.descripcion}`
          }
          renderInput={(params) => (
            <TextField {...params} label="Buscar producto" inputRef={inputRef} />
          )}
        />

        {/* ---------- TABLA ---------- */}
        <Paper sx={{ mb: 3 }}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Código</TableCell>
                <TableCell>Descripción</TableCell>
                <TableCell>Cantidad</TableCell>
                <TableCell>Total</TableCell>
                <TableCell />
              </TableRow>
            </TableHead>
            <TableBody>
              {detalleVenta.map((i) => (
                <TableRow key={i.productoid}>
                  <TableCell>{i.codigo}</TableCell>
                  <TableCell>{i.descripcion}</TableCell>
                  <TableCell>{i.cantidad}</TableCell>
                  <TableCell>${i.preciototal}</TableCell>
                  <TableCell>
                    <IconButton
                      color="error"
                      onClick={() =>
                        setDetalleVenta((p) =>
                          p.filter((x) => x.productoid !== i.productoid)
                        )
                      }
                    >
                      <DeleteIcon />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Paper>

        {/* ---------- PAGOS ---------- */}
        <Typography variant="h6">Formas de pago</Typography>

        {pagos.map((p, i) => (
          <Grid container spacing={2} key={i} mb={1}>
            <Grid item xs={5}>
              <TextField
                select
                fullWidth
                value={p.metodo}
                onChange={(e) => {
                  const n = [...pagos];
                  n[i].metodo = e.target.value;
                  setPagos(n);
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
                fullWidth
                type="number"
                value={p.monto}
                disabled={p.metodo === "efectivo"}
                onChange={(e) => {
                  const n = [...pagos];
                  n[i].monto = Number(e.target.value);
                  setPagos(n);
                }}
              />
            </Grid>
            <Grid item xs={2}>
              {pagos.length > 1 && (
                <IconButton
                  color="error"
                  onClick={() =>
                    setPagos((p) => p.filter((_, idx) => idx !== i))
                  }
                >
                  <DeleteIcon />
                </IconButton>
              )}
            </Grid>
          </Grid>
        ))}

        <Button
          sx={{ mt: 1 }}
          variant="outlined"
          onClick={() =>
            setPagos((p) => [...p, { metodo: "mercadolibre", monto: 0 }])
          }
        >
          Agregar otro medio de pago
        </Button>

        <Typography variant="h6" sx={{ mt: 3 }}>
          Total: ${total}
        </Typography>

        <Box textAlign="right">
          <Button
            variant="contained"
            color="success"
            onClick={handleConfirmar}
            disabled={isSubmitting}
          >
            Confirmar Venta
          </Button>
        </Box>
      </Paper>

      {/* ---------- SNACKBAR ---------- */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={3000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
      >
        <Alert severity={snackbar.severity} variant="filled">
          {snackbar.message}
        </Alert>
      </Snackbar>
    </>
  );
};

export default VentaPage;

