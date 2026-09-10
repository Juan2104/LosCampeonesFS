// src/components/Productos/ProductoForm.jsx
import { useEffect, useState } from 'react';
import { TextField, Button, MenuItem, Grid, Select, InputLabel, FormControl, CircularProgress, Box } from '@mui/material';

const ProductoForm = ({ onSave, productoSeleccionado, resetForm, loading, rubros = [] }) => {
  const [formData, setFormData] = useState({
    codigo_producto: '',
    descripcion: '',
    precio: '',
    idrubro: '',
  });

  useEffect(() => {
    if (productoSeleccionado) {
      setFormData(productoSeleccionado);
    } else {
      setFormData({ codigo_producto: '', descripcion: '', precio: '', idrubro: '' });
    }
  }, [productoSeleccionado]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.codigo_producto || !formData.descripcion || !formData.precio || !formData.idrubro) return;
    onSave(formData);
    setFormData({ codigo_producto: '', descripcion: '', precio: '', idrubro: '' });
    resetForm();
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
