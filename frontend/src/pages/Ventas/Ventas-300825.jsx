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
} from "@mui/material";
import { useState, useEffect } from "react";
import dayjs from "dayjs";
import { getStock } from '../../api/stockApi';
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

useEffect(() => {
  const fetchStock = async () => {
    const data = await getStock();
    setProductosDisponibles(data); // ahora contiene items reales de stock
  };
  fetchStock();
}, []);

  useEffect(() => {
    const sumaTotal = detalleVenta.reduce(
      (acc, item) => acc + item.preciototal,
      0
    );
    setTotal(sumaTotal);
  }, [detalleVenta]);

  const handleScanProducto = () => {
  if (!Array.isArray(productosDisponibles)) {
    alert("⚠️ Los productos aún no están cargados.");
    return;
  }

  const encontradoIndex = productosDisponibles.findIndex(
    (p) => p.codigo === codigoProducto
  );

  if (encontradoIndex === -1) {
    alert("❌ Producto no encontrado");
    return;
  }

  const producto = productosDisponibles[encontradoIndex];

  if (producto.cantidad <= 0) {
    alert("❌ No hay stock disponible para este producto");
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

  // Actualizar stock local
  const nuevaListaProductos = [...productosDisponibles];
  nuevaListaProductos[encontradoIndex] = {
    ...producto,
    cantidad: producto.cantidad - 1,
  };

  setProductosDisponibles(nuevaListaProductos);
  setDetalleVenta(nuevaListaDetalle);
  setCodigoProducto("");
};


  const handleConfirmar = async () => {
    const venta = {
      fecha,
      metodopago,
      usuarioalta: "admin", // o traelo de localStorage
      detalles: detalleVenta.map((item) => ({
        productoid: item.productoid,
        cantidad: item.cantidad,
        preciounitario: item.preciounitario,
        preciototal: item.preciototal,
      })),
    };

    try {
      await createVenta(venta);
      alert("✅ Venta registrada con éxito");
      // limpiar
      setDetalleVenta([]);
      setTotal(0);
    } catch (error) {
      console.error(error);
      alert("❌ Error al registrar venta");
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
        <Grid item xs={8} sm={6}>
          <TextField
            label="Código de producto"
            value={codigoProducto}
            onChange={(e) => setCodigoProducto(e.target.value)}
            fullWidth
            onKeyDown={(e) => e.key === "Enter" && handleScanProducto()}
          />
        </Grid>
        <Grid item xs={4} sm={2}>
          <Button fullWidth variant="contained" onClick={handleScanProducto}>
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
                  <TableCell>{item.cantidad}</TableCell>
                  <TableCell>{productoOriginal?.cantidad ?? "—"}</TableCell>
                  <TableCell>
                    ${Number(item.preciounitario).toFixed(2)}
                  </TableCell>
                  <TableCell>${Number(item.preciototal).toFixed(2)}</TableCell>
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
    </Paper>
  );
};

export default VentaPage;
