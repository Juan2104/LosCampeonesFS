import { useEffect, useState } from 'react';
import { TextField, Button, MenuItem, Grid, Select, InputLabel, FormControl, CircularProgress, Box, FormControlLabel, Switch, Typography } from '@mui/material';

const ProductoForm = ({ onSave, productoSeleccionado, resetForm, loading, rubros = [] }) => {
  const [formData, setFormData] = useState({
    codigo_producto: '',
    descripcion: '',
    precio: '',
    idrubro: '',
    esBalanza: false, // 👈 Nuevo campo
  });

  useEffect(() => {
    if (productoSeleccionado) {
      setFormData({
        ...productoSeleccionado,
        precio: productoSeleccionado.esBalanza ? "" : productoSeleccionado.precio
      });
    } else {
      setFormData({
        codigo_producto: '',
        descripcion: '',
        precio: '',
        idrubro: '',
        esBalanza: false,
      });
    }
  }, [productoSeleccionado]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };
const handleSubmit = (e) => {
  e.preventDefault();

  if (!formData.codigo_producto || !formData.descripcion || !formData.idrubro)
    return;

  // Si NO es balanza → precio obligatorio
  if (!formData.esBalanza && (!formData.precio || formData.precio <= 0)) {
    alert("Debe ingresar un precio para productos no pesables.");
    return;
  }

  // 🔥 Si es balanza → forzar precio = 0 para evitar error SQL
  const payload = {
    ...formData,
    precio: formData.esBalanza ? 0 : Number(formData.precio),
  };

  onSave(payload);
};

  return (
    <form onSubmit={handleSubmit} style={{ paddingBottom: '1rem' }}>
      <Grid container spacing={2} alignItems="center">

        <Grid item xs={12} sm={3}>
          <TextField
            name="codigo_producto"
            label="Código"
            value={formData.codigo_producto}
            onChange={handleChange}
            fullWidth
            required
          />
        </Grid>

        <Grid item xs={12} sm={3}>
          <TextField
            name="descripcion"
            label="Descripción"
            value={formData.descripcion}
            onChange={handleChange}
            fullWidth
            required
          />
        </Grid>

        {/* 🔥 Checkbox de balanza */}
        <Grid item xs={12} sm={3}>
          <FormControlLabel
            control={
              <Switch
                checked={formData.esBalanza}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    esBalanza: e.target.checked,
                    precio: e.target.checked ? "" : formData.precio
                  })
                }
              />
            }
            label="¿Producto por pesaje?"
          />

          {formData.esBalanza && (
            <Typography variant="caption" color="primary">
              El precio se define al vender el producto.
            </Typography>
          )}
        </Grid>

        {/* 🔥 Solo mostrar precio si NO es balanza */}
        {!formData.esBalanza && (
          <Grid item xs={12} sm={2}>
            <TextField
              name="precio"
              label="Precio"
              type="number"
              value={formData.precio}
              onChange={handleChange}
              fullWidth
              required
            />
          </Grid>
        )}

        <Grid item xs={12} sm={2}>
          <FormControl fullWidth required>
            <InputLabel id="rubro-label">Rubro</InputLabel>
            <Select
              labelId="rubro-label"
              name="idrubro"
              value={formData.idrubro}
              onChange={handleChange}
              label="Rubro"
            >
              <MenuItem value="">Seleccionar</MenuItem>
              {(Array.isArray(rubros) ? rubros : []).map((rubro) => (
                <MenuItem key={rubro.id} value={rubro.id}>{rubro.descripcion}</MenuItem>
              ))}
            </Select>
          </FormControl>
        </Grid>

        <Grid item xs={12} sm={2}>
          <Box display="flex" justifyContent="center" alignItems="center" height="100%">
            <Button
              type="submit"
              variant="contained"
              color="primary"
              disabled={loading}
              fullWidth
            >
              {loading ? <CircularProgress size={24} color="inherit" /> : 'Guardar'}
            </Button>
          </Box>
        </Grid>
      </Grid>
    </form>
  );
};

export default ProductoForm;
