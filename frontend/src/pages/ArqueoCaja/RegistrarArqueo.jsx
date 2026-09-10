import React, { useState } from "react";
import {
  Box,
  Typography,
  Paper,
  TextField,
  Button,
  Alert,
  Grid,
  Divider,
} from "@mui/material";
import MonetizationOnIcon from "@mui/icons-material/MonetizationOn";
import api from "../../api/axiosConfig";

const RegistrarArqueo = () => {
  const [efectivo, setEfectivo] = useState("");
  const [mp, setMp] = useState("");
  const [observacion, setObservacion] = useState("");
  const [resultado, setResultado] = useState(null);
  const [loading, setLoading] = useState(false);

  const usuarioGuardado = localStorage.getItem("usuario");
  const usuario = usuarioGuardado
    ? usuarioGuardado.replace(/"/g, "")
    : "cobrador1";

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setResultado(null);

    try {
      const res = await api.post("/arqueos", {
        usuario,
        declaradoEfectivo: parseFloat(efectivo),
        declaradoMercadoPago: parseFloat(mp),
        observacion,
      });

      setResultado(res.data);
    } catch (error) {
      alert("Error al registrar el arqueo");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Paper elevation={3} sx={{ p: 3, mb: 5 }}>
      <Box maxWidth={600} mx="auto">
        <Paper
          elevation={4}
          sx={{
            p: 5,
            borderRadius: 4,
            backgroundColor: "#fff",
          }}
        >
          <Typography variant="h5" gutterBottom>
            Arqueo de Caja{" "}
          </Typography>

          <Divider sx={{ my: 3 }} />

          <form onSubmit={handleSubmit}>
            <Grid container spacing={3}>
              <Grid item xs={12}>
                <TextField
                  label="Efectivo contado ($)"
                  type="number"
                  fullWidth
                  required
                  value={efectivo}
                  onChange={(e) => setEfectivo(e.target.value)}
                  inputProps={{ min: 0 }}
                />
              </Grid>

              <Grid item xs={12}>
                <TextField
                  label="Mercado Pago contado ($)"
                  type="number"
                  fullWidth
                  required
                  value={mp}
                  onChange={(e) => setMp(e.target.value)}
                  inputProps={{ min: 0 }}
                />
              </Grid>

              <Grid item xs={12}>
                <TextField
                  label="Observación (opcional)"
                  multiline
                  fullWidth
                  rows={3}
                  value={observacion}
                  onChange={(e) => setObservacion(e.target.value)}
                />
              </Grid>

              <Grid item xs={12}>
                <Button
                  variant="contained"
                  type="submit"
                  fullWidth
                  size="large"
                  disabled={loading}
                  startIcon={<MonetizationOnIcon />}
                  sx={{
                    backgroundColor: "#4caf50",
                    fontWeight: "bold",
                    "&:hover": { backgroundColor: "#43a047" },
                  }}
                >
                  Confirmar Arqueo
                </Button>
              </Grid>
            </Grid>
          </form>

          {resultado && (
            <Box sx={{ mt: 4 }}>
              <Divider sx={{ mb: 3 }} />
              <Typography variant="h6" gutterBottom>
                Resultado del Arqueo
              </Typography>

              <Alert
                severity={
                  Number(resultado.diferenciaEfectivo) === 0 ? "success" : "error"
                }
                sx={{ mt: 2 }}
              >
                <strong>Efectivo:</strong> Declarado: $
                {resultado.declaradoEfectivo} | Calculado: $
                {resultado.calculadoEfectivo} → Diferencia:{" "}
                <strong>{resultado.diferenciaEfectivo}</strong>
              </Alert>

              <Alert
                severity={
                  Number(resultado.diferenciaMercadoPago) === 0 ? "success" : "error"
                }
                sx={{ mt: 2 }}
              >
                <strong>Mercado Pago:</strong> Declarado: $
                {resultado.declaradoMercadoPago} | Calculado: $
                {resultado.calculadoMercadoPago} → Diferencia:{" "}
                <strong>{resultado.diferenciaMercadoPago}</strong>
              </Alert>
            </Box>
          )}
        </Paper>
      </Box>
    </Paper>
  );
};

export default RegistrarArqueo;
