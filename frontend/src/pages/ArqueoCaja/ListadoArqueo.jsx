import { useEffect, useState } from "react";
import {
  Paper,
  Typography,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  CircularProgress,
  Box,
} from "@mui/material";
import dayjs from "dayjs";
import api from "../../api/axiosConfig";

const ListadoArqueos = () => {
  const [arqueos, setArqueos] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const cargar = async () => {
      try {
        const response = await api.get("/arqueos");
        setArqueos(response.data);
      } catch (error) {
        console.error("❌ Error al cargar arqueos", error);
      } finally {
        setLoading(false);
      }
    };
    cargar();
  }, []);

  return (
    <Paper sx={{ padding: 3 }}>
      <Typography variant="h5" gutterBottom>
        Listado de Arqueos
      </Typography>

      {loading ? (
        <Box display="flex" justifyContent="center" mt={4}>
          <CircularProgress />
        </Box>
      ) : (
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Fecha</TableCell>
              <TableCell>Usuario</TableCell>
              <TableCell>Declarado Efectivo</TableCell>
              <TableCell>Declarado MP</TableCell>
              <TableCell>Calculado Efectivo</TableCell>
              <TableCell>Calculado MP</TableCell>
              <TableCell>Diferencia Efectivo</TableCell>
              <TableCell>Diferencia MP</TableCell>
              <TableCell>Observación</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {arqueos.map((a) => (
              <TableRow key={a.id}>
                <TableCell>
                  {dayjs(a.fecha).format("DD/MM/YYYY HH:mm")}
                </TableCell>
                <TableCell>{a.usuario ?? "-"}</TableCell>
                <TableCell>${Number(a.declaradoEfectivo).toFixed(2)}</TableCell>
                <TableCell>${Number(a.declaradoMercadoPago).toFixed(2)}</TableCell>
                <TableCell>${Number(a.calculadoEfectivo).toFixed(2)}</TableCell>
                <TableCell>${Number(a.calculadoMercadoPago).toFixed(2)}</TableCell>
                <TableCell
                  sx={{ color: Number(a.diferenciaEfectivo) === 0 ? "green" : "red" }}
                >
                  {a.diferenciaEfectivo}
                </TableCell>
                <TableCell
                  sx={{ color: Number(a.diferenciaMercadoPago) === 0 ? "green" : "red" }}
                >
                  {a.diferenciaMercadoPago}
                </TableCell>
                <TableCell>{a.observacion || "-"}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </Paper>
  );
};

export default ListadoArqueos;
