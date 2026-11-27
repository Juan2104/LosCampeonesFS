import React, { useState, useRef } from "react";
import {
  Box,
  TextField,
  Button,
  Typography,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  IconButton,
  Grid,
  Paper,
  Snackbar,
  Alert,
} from "@mui/material";
import DeleteIcon from "@mui/icons-material/Delete";
import { postIngresoStock } from "../../api/stockApi";
import { getProductoPorCodigo } from "../../api/productoApi";

const IngresoStock = () => {
  const [cabecera, setCabecera] = useState({
    nrocomprobante: "",
    nroordenproveedor: "",
    proveedornombre: "",
    preciototal: 0,
    usuario: "juan",
  });

  const [productoActual, setProductoActual] = useState({
    productoid: "", // ID real del producto
    codigo: "", // código de barras visible
    descripcion: "",
    cantidad: 0,
    fechavencimiento: "",
  });

  const [detalle, setDetalle] = useState([]);
  const [mensaje, setMensaje] = useState({ texto: "", tipo: "success" });
  const [openSnackbar, setOpenSnackbar] = useState(false);
  // Evita registrar el mismo ingreso varias veces por doble click.
  // El ref corta en el acto; el estado deshabilita el botón visualmente.
  const enviandoRef = useRef(false);
  const [enviando, setEnviando] = useState(false);

  const mostrarMensaje = (texto, tipo = "success") => {
    setMensaje({ texto, tipo });
    setOpenSnackbar(true);
  };

  const handleAgregarProducto = () => {
    if (
      !productoActual.productoid ||
      !productoActual.descripcion ||
      !productoActual.cantidad
    ) {
      mostrarMensaje("⚠️ Completá los campos del producto", "warning");
      return;
    }

    // Verifica si el producto ya está en el detalle
    const yaExiste = detalle.some(
      (p) => p.productoid === productoActual.productoid
    );
    if (yaExiste) {
      mostrarMensaje("⚠️ Este producto ya fue agregado", "warning");
      return;
    }

    setDetalle((prev) => [...prev, { ...productoActual }]);
    setProductoActual({
      productoid: "",
      codigo: "",
      descripcion: "",
      cantidad: 1,
      fechavencimiento: "",
    });
  };

  const handleEliminarProducto = (index) => {
    const nuevo = [...detalle];
    nuevo.splice(index, 1);
    setDetalle(nuevo);
  };

  const handleBuscarProducto = async () => {
  const codigo = productoActual.codigo.trim();
  if (!codigo) return;

  try {
    const producto = await getProductoPorCodigo(codigo);

    if (producto && producto.id) {
      // Si ya estaba cargado ese código, simplemente sumamos cantidad
      if (
        productoActual.productoid === producto.id &&
        productoActual.descripcion === producto.descripcion
      ) {
        setProductoActual((prev) => ({
          ...prev,
          cantidad: prev.cantidad + 1,
        }));
      } else {
        // Es una nueva búsqueda de producto
        setProductoActual({
          productoid: producto.id,
          codigo: codigo,
          descripcion: producto.descripcion,
          cantidad: 1,
          fechavencimiento: "",
        });
      }
    } else {
      mostrarMensaje("Producto no encontrado", "error");
    }
  } catch (error) {
    console.error("Error al buscar producto:", error);
    mostrarMensaje("❌ Error al buscar producto", "error");
  }
};


  const handleConfirmarIngreso = async () => {
    if (enviandoRef.current) return;
    enviandoRef.current = true;
    setEnviando(true);

    const payload = {
      ...cabecera,
      fecha: new Date().toISOString().split("T")[0],
      detalles: detalle.map(({ productoid,descripcion,codigo, cantidad, fechavencimiento }) => ({
        productoid,
        descripcion,
        codigo,
        cantidad,
        
        fechavencimiento,
      })),
    };

    try {
      const res = await postIngresoStock(payload);
      if (res && res.ingresoId) {
        mostrarMensaje("✅ Ingreso registrado correctamente");
        setCabecera({
          nrocomprobante: "",
          nroordenproveedor: "",
          proveedornombre: "",
          preciototal: 0,
          usuario: "juan",
        });
        setDetalle([]);
      } else {
        mostrarMensaje(res?.error || "❌ Error al registrar ingreso", "error");
      }
    } catch (error) {
      console.error(error);
      mostrarMensaje(
        error.response?.data?.error
          ? `❌ ${error.response.data.error}`
          : "❌ Error de conexión al registrar ingreso",
        "error"
      );
    } finally {
      enviandoRef.current = false;
      setEnviando(false);
    }
  };

  return (
    <Paper sx={{ padding: 3 }}>
      <Typography variant="h5" gutterBottom>
        Ingreso de Stock
      </Typography>

      {/* Cabecera */}
      <Grid container spacing={2}>
        <Grid item xs={12} sm={3}>
          <TextField
            fullWidth
            label="N° Comprobante"
            value={cabecera.nrocomprobante}
            onChange={(e) =>
              setCabecera({ ...cabecera, nrocomprobante: e.target.value })
            }
          />
        </Grid>
        <Grid item xs={12} sm={3}>
          <TextField
            fullWidth
            label="Orden Proveedor"
            value={cabecera.nroordenproveedor}
            onChange={(e) =>
              setCabecera({ ...cabecera, nroordenproveedor: e.target.value })
            }
          />
        </Grid>
        <Grid item xs={12} sm={3}>
          <TextField
            fullWidth
            label="Proveedor"
            value={cabecera.proveedornombre}
            onChange={(e) =>
              setCabecera({ ...cabecera, proveedornombre: e.target.value })
            }
          />
        </Grid>
        <Grid item xs={12} sm={3}>
            <TextField
              fullWidth
              label="Precio Total"
              type="number"
              value={cabecera.preciototal}
                   onChange={(e) =>
              setCabecera({ ...cabecera, preciototal: e.target.value })
            }
            />
          </Grid>
      </Grid>

      {/* Agregar producto */}
      <Box mt={4}>
        <Typography variant="h6">Agregar Producto</Typography>
        <Grid container spacing={2}>
          <Grid item xs={12} sm={3}>
            <TextField
              fullWidth
              label="Código Producto"
              value={productoActual.codigo}
              onChange={(e) =>
                setProductoActual({ ...productoActual, codigo: e.target.value })
              }
              onKeyDown={async (e) => {
                if (e.key === "Enter") {
                  await handleBuscarProducto();
                }
              }}
              autoFocus
            />
          </Grid>
          <Grid item xs={12} sm={3}>
            <TextField
              fullWidth
              label="Descripción"
              value={productoActual.descripcion}
              InputProps={{ readOnly: true }}
            />
          </Grid>
          <Grid item xs={12} sm={2}>
            <TextField
              fullWidth
              label="Cantidad"
              type="number"
              value={productoActual.cantidad}
              onChange={(e) =>
                setProductoActual({
                  ...productoActual,
                  cantidad: parseInt(e.target.value) || 1,
                })
              }
            />
          </Grid>
          
          <Grid item xs={12} sm={2}>
            <TextField
              fullWidth
              label="Fecha Vto"
              type="date"
              InputLabelProps={{ shrink: true }}
              value={productoActual.fechavencimiento}
              onChange={(e) =>
                setProductoActual({
                  ...productoActual,
                  fechavencimiento: e.target.value,
                })
              }
            />
          </Grid>
          <Grid item xs={12}>
            <Button
              variant="contained"
              onClick={handleAgregarProducto}
              disabled={
                !productoActual.productoid ||
                !productoActual.descripcion ||
                !productoActual.cantidad
              }
            >
              Agregar al Ingreso
            </Button>
          </Grid>
        </Grid>
      </Box>

      {/* Detalle */}
      <Box mt={4}>
        <Typography variant="h6">Detalle del Ingreso</Typography>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>#</TableCell>
              <TableCell>Descripción</TableCell>
              <TableCell>Cantidad</TableCell>
              <TableCell>Vencimiento</TableCell>
              <TableCell>Acción</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {detalle.map((item, index) => (
              <TableRow key={index}>
                <TableCell>{index + 1}</TableCell>
                <TableCell>{item.descripcion}</TableCell>
                <TableCell>{item.cantidad}</TableCell>
                <TableCell>{item.fechavencimiento || "-"}</TableCell>
                <TableCell>
                  <IconButton
                    onClick={() => handleEliminarProducto(index)}
                    color="error"
                  >
                    <DeleteIcon />
                  </IconButton>
                </TableCell>
              </TableRow>
            ))}
            {detalle.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} align="center">
                  No hay productos cargados
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Box>

      {/* Confirmar */}
      <Box mt={4}>
        <Button
          variant="contained"
          color="primary"
          onClick={handleConfirmarIngreso}
          disabled={enviando || detalle.length === 0 || !cabecera.nrocomprobante}
        >
          {enviando ? "Registrando..." : "Confirmar Ingreso"}
        </Button>
      </Box>

      <Snackbar
        open={openSnackbar}
        autoHideDuration={3000}
        onClose={() => setOpenSnackbar(false)}
        anchorOrigin={{ vertical: "top", horizontal: "center" }}
      >
        <Alert
          onClose={() => setOpenSnackbar(false)}
          severity={mensaje.tipo}
          variant="filled"
          sx={{ width: "100%" }}
        >
          {mensaje.texto}
        </Alert>
      </Snackbar>
    </Paper>
  );
};

export default IngresoStock;
