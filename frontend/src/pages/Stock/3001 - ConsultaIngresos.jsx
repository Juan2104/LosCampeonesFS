import React, { useEffect, useState } from "react";
import {
  Box,
  Typography,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  Paper,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
} from "@mui/material";
import VisibilityIcon from "@mui/icons-material/Visibility";
import { getIngresos, getIngresoDetalle } from "../../api/stockApi";

const ConsultaIngresos = () => {
  const [ingresos, setIngresos] = useState([]);
  const [detalleActual, setDetalleActual] = useState([]);
  const [openDetalle, setOpenDetalle] = useState(false);

  useEffect(() => {
    const fetchIngresos = async () => {
      try {
        const data = await getIngresos();
        setIngresos(data.ingresos);
      } catch (error) {
        console.error("Error al cargar ingresos:", error);
      }
    };

    fetchIngresos();
  }, []);

  const verDetalle = async (id) => {
    try {
      const detalle = await getIngresoDetalle(id);
    console.log("Detalle recibido:", detalle);
      setDetalleActual(Array.isArray(detalle.detalles) ? detalle.detalles : []);
      setOpenDetalle(true);
    } catch (error) {
      console.error("Error al cargar detalle:", error);
    }
  };

  return (
    <Paper elevation={3}
  sx={{
    maxWidth: '1200px',   // ensanchamos el contenido sin que se vea estirado
    mx: 'auto',           // centra horizontalmente
    px: 4,
    py: 5,
    borderRadius: 3,      // bordes suaves
    backgroundColor: '#fff' // por si estás usando colores de fondo
  }}>
      <Typography variant="h5" gutterBottom>
        Consulta de Ingresos
      </Typography>

      <Table>
        <TableHead>
          <TableRow>
            <TableCell>#</TableCell>
            <TableCell>N° Comprobante</TableCell>
            <TableCell>Orden Proveedor</TableCell>
            <TableCell>Proveedor</TableCell>
            <TableCell>Fecha</TableCell>
            <TableCell>Precio Total</TableCell>
            <TableCell>Usuario</TableCell>
            <TableCell>Detalles</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {ingresos.map((ing, i) => (
            <TableRow key={ing.id}>
              <TableCell>{i + 1}</TableCell>
              <TableCell>{ing.nrocomprobante}</TableCell>
              <TableCell>{ing.nroordenproveedor}</TableCell>
              <TableCell>{ing.proveedornombre}</TableCell>
              <TableCell>{ing.fecha}</TableCell>
              <TableCell>${ing.preciototal}</TableCell>
              <TableCell>{ing.usuario}</TableCell>
              <TableCell>
                <IconButton onClick={() => verDetalle(ing.id)}>
                  <VisibilityIcon />
                </IconButton>
              </TableCell>
            </TableRow>
          ))}
          {ingresos.length === 0 && (
            <TableRow>
              <TableCell colSpan={8} align="center">
                No hay ingresos registrados
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>

      {/* Modal Detalle */}
      <Dialog open={openDetalle} onClose={() => setOpenDetalle(false)} fullWidth>
        <DialogTitle>Detalle del Ingreso</DialogTitle>
        <DialogContent>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>#</TableCell>
                <TableCell>Descripción</TableCell>
                <TableCell>Cantidad</TableCell>
                <TableCell>Vencimiento</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {detalleActual.map((item, i) => (
                <TableRow key={i}>
                  <TableCell>{i + 1}</TableCell>
                  <TableCell>{item.descripcion}</TableCell>
                  <TableCell>{item.cantidad}</TableCell>
                  <TableCell>{item.fechavencimiento || "-"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenDetalle(false)}>Cerrar</Button>
        </DialogActions>
      </Dialog>
    </Paper>
  );
};

export default ConsultaIngresos;
