// src/pages/Productos/AltaProducto.jsx
import { useEffect, useState } from "react";
import {
  Container,
  TextField,
  Select,
  MenuItem,
  Typography,
  Box,
  Snackbar,
  Alert,
  Grid,
  Pagination,
  Button,
  Paper,
  CircularProgress,
} from "@mui/material";
import {
  getProductos,
  createProducto,
  updateProducto,
  deleteProducto,
} from "../../api/productoApi";
import { getRubros } from "../../api/rubroApi";
import ProductoForm from "../../components/Productos/ProductoForm";
import ProductoTable from "../../components/Productos/ProductoTable";
import * as XLSX from "xlsx";
import { saveAs } from "file-saver";

const AltaProducto = () => {
  const [productos, setProductos] = useState([]);
  const [rubros, setRubros] = useState([]);
  const [productoSeleccionado, setProductoSeleccionado] = useState(null);
  const [mensaje, setMensaje] = useState("");
  const [busqueda, setBusqueda] = useState("");
  const [rubroFiltro, setRubroFiltro] = useState("");
  const [pagina, setPagina] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [loading, setLoading] = useState(false);
  const [ordenCampo, setOrdenCampo] = useState("codigo_producto");
  const [ordenDireccion, setOrdenDireccion] = useState("asc");
  const [formKey, setFormKey] = useState(Date.now());
  const [saving, setSaving] = useState(false);

  const LIMIT = 5;

  useEffect(() => {
    getRubros().then(setRubros);
  }, []);

  useEffect(() => {
    fetchProductos();
  }, [pagina, rubroFiltro, busqueda, ordenCampo, ordenDireccion]);

  const fetchProductos = async () => {
    setLoading(true);
    try {
      const res = await getProductos({
        search: busqueda,
        rubro: rubroFiltro,
        page: pagina,
        limit: LIMIT,
        sort: ordenCampo,
        direction: ordenDireccion,
      });
      setProductos(Array.isArray(res) ? res : res.productos || []);
      setTotalPaginas(res.totalPages || 1);
    } finally {
      setLoading(false);
    }
  };

  const guardarProducto = async (data) => {
    setSaving(true);
    try {
      if (data.id) {
        await updateProducto(data.id, { ...data, usuario_edicion: "admin" });
        setMensaje("Producto actualizado");
      } else {
        await createProducto({ ...data, usuario_alta: "admin" });
        setMensaje("Producto creado");
      }
      setProductoSeleccionado(null);
      setFormKey(Date.now());
      fetchProductos();
    } finally {
      setSaving(false);
    }
  };

  const eliminarProducto = async (id) => {
    await deleteProducto(id);
    setMensaje("Producto eliminado");
    fetchProductos();
  };

  const handleEliminarConConfirmacion = (id) => {
    if (window.confirm("¿Estás seguro que deseas eliminar este producto?")) {
      eliminarProducto(id);
    }
  };

const exportarExcel = () => {
  const data = productos.map((p) => ({
    Código: p.codigo_producto,
    Descripción: p.descripcion,
    Precio: p.esBalanza ? "—" : p.precio,
    Rubro: p.rubro?.descripcion || "",
    Balanza: p.esBalanza ? "Sí" : "No",
  }));

    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Productos");

    const excelBuffer = XLSX.write(workbook, {
      bookType: "xlsx",
      type: "array",
    });
    const file = new Blob([excelBuffer], { type: "application/octet-stream" });
    saveAs(file, "productos.xlsx");
  };

  const limpiarFiltros = () => {
    setBusqueda("");
    setRubroFiltro("");
    setPagina(1);
  };

  const alternarOrden = (campo) => {
    if (ordenCampo === campo) {
      setOrdenDireccion(ordenDireccion === "asc" ? "desc" : "asc");
    } else {
      setOrdenCampo(campo);
      setOrdenDireccion("asc");
    }
  };

  return (
    <Paper >
      <Paper elevation={3} sx={{ p: 3, mb: 5 }}>
        <Typography variant="h6" mb={2}>
          Nuevo Producto
        </Typography>
        <ProductoForm
          key={formKey}
          onSave={guardarProducto}
          productoSeleccionado={productoSeleccionado}
          resetForm={() => setProductoSeleccionado(null)}
          loading={saving}
          rubros={rubros}
        />
      </Paper>

      <Box elevation={3} sx={{ p: 3, mb: 5 }}>
        <Typography variant="h6" mb={2}>
          Listado de Productos
        </Typography>

        <Grid container spacing={2} mb={2}>
          <Grid item xs={12} sm={3}>
            <TextField
              label="Buscar por código o descripción"
              fullWidth
              value={busqueda}
              onChange={(e) => {
                setBusqueda(e.target.value);
                setPagina(1);
              }}
            />
          </Grid>
          <Grid item xs={12} sm={3}>
            <Select
              displayEmpty
              fullWidth
              value={rubroFiltro}
              onChange={(e) => {
                setRubroFiltro(e.target.value);
                setPagina(1);
              }}
            >
              <MenuItem value="">Todos los rubros</MenuItem>
              {rubros.map((r) => (
                <MenuItem key={r.id} value={r.id}>
                  {r.descripcion}
                </MenuItem>
              ))}
            </Select>
          </Grid>
          <Grid item xs={12} sm={3}>
            <Button variant="outlined" onClick={limpiarFiltros} fullWidth>
              Limpiar filtros
            </Button>
          </Grid>
          <Grid item xs={12} sm={3} textAlign="right">
            <Button variant="outlined" onClick={exportarExcel} fullWidth>
              Exportar a Excel
            </Button>
          </Grid>
        </Grid>

        <Typography variant="body2" mt={1} mb={2}>
          Mostrando {productos.length} producto(s)
        </Typography>

        {loading ? (
          <Box display="flex" justifyContent="center" mt={4}>
            <CircularProgress />
          </Box>
        ) : (
          <>
            <ProductoTable
              productos={productos}
              onEdit={setProductoSeleccionado}
              onDelete={handleEliminarConConfirmacion}
              onSort={alternarOrden}
              sortField={ordenCampo}
              sortDirection={ordenDireccion}
            />
            <Box mt={2} display="flex" justifyContent="center">
              <Pagination
                count={totalPaginas}
                page={pagina}
                onChange={(_, value) => setPagina(value)}
                color="primary"
              />
            </Box>
          </>
        )}
      </Box>

      <Snackbar
        open={!!mensaje}
        autoHideDuration={3000}
        onClose={() => setMensaje("")}
      >
        <Alert severity="success">{mensaje}</Alert>
      </Snackbar>
    </Paper>
  );
};

export default AltaProducto;
