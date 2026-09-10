import { useEffect, useState, useCallback } from "react";
import {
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
  const [busquedaDebounced, setBusquedaDebounced] = useState("");
  const [rubroFiltro, setRubroFiltro] = useState("");
  const [pagina, setPagina] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [ordenCampo, setOrdenCampo] = useState("fecha_alta");
  const [ordenDireccion, setOrdenDireccion] = useState("desc");
  const [formKey, setFormKey] = useState(Date.now());
  const [saving, setSaving] = useState(false);

  const LIMIT = 15;

  const usuarioGuardado = localStorage.getItem("usuario");
  const usuarioActual = usuarioGuardado
    ? usuarioGuardado.replace(/"/g, "")
    : "admin";

  const [errorMensaje, setErrorMensaje] = useState("");
const [tipoMensaje, setTipoMensaje] = useState("success"); 
// success | error


  // ==============================
  // Cargar rubros
  // ==============================
  useEffect(() => {
    getRubros()
      .then(setRubros)
      .catch((err) => console.error("Error cargando rubros", err));
  }, []);

  // ==============================
  // Debounce búsqueda
  // ==============================
  useEffect(() => {
    const timer = setTimeout(() => {
      setBusquedaDebounced(busqueda);
    }, 300);

    return () => clearTimeout(timer);
  }, [busqueda]);

  // ==============================
  // Fetch productos
  // ==============================
  const fetchProductos = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getProductos({
        search: busquedaDebounced,
        rubro: rubroFiltro,
        page: pagina,
        limit: LIMIT,
        sort: ordenCampo,
        direction: ordenDireccion,
      });

      setProductos(res.productos || []);
      setTotalPaginas(res.totalPages || 1);
      setTotal(res.total || 0);
    } catch (error) {
      console.error("Error al traer productos:", error);
      setProductos([]);
      setTotalPaginas(1);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [pagina, rubroFiltro, busquedaDebounced, ordenCampo, ordenDireccion]);

  useEffect(() => {
    fetchProductos();
  }, [fetchProductos]);

  // ==============================
  // Guardar producto
  // ==============================
  const guardarProducto = async (data) => {
  setSaving(true);
  try {
    if (data.id) {
      await updateProducto(data.id, {
        ...data,
        usuario_edicion: usuarioActual,
      });
      setMensaje("Producto actualizado correctamente");
      setTipoMensaje("success");
    } else {
      await createProducto({
        ...data,
        usuario_alta: usuarioActual,
      });
      setMensaje("Producto creado correctamente");
      setTipoMensaje("success");
    }

    setProductoSeleccionado(null);
    setFormKey(Date.now());
    fetchProductos();

  } catch (error) {
    console.error("Error guardando producto:", error);

    const mensajeBackend =
      error?.response?.data?.error || "Error al guardar el producto";

    setMensaje(mensajeBackend);
    setTipoMensaje("error");
  } finally {
    setSaving(false);
  }
};

  // ==============================
  // Eliminar producto
  // ==============================
  const eliminarProducto = async (id) => {
  try {
    await deleteProducto(id);

    setMensaje("Producto eliminado correctamente");
    setTipoMensaje("success");

    // 👇 manejar paginación
    if (productos.length === 1 && pagina > 1) {
      setPagina((prev) => prev - 1);
    } else {
      fetchProductos();
    }

  } catch (error) {
    const mensajeBackend =
      error?.response?.data?.error || "Error al eliminar el producto";

    setMensaje(mensajeBackend);
    setTipoMensaje("error");
  }
};


  const handleEliminarConConfirmacion = (id) => {
    if (window.confirm("¿Estás seguro que deseas eliminar este producto?")) {
      eliminarProducto(id);
    }
  };

  // ==============================
  // Exportar Excel
  // ==============================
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

    const file = new Blob([excelBuffer], {
      type: "application/octet-stream",
    });

    saveAs(file, "productos.xlsx");
  };

  // ==============================
  // Filtros
  // ==============================
  const limpiarFiltros = () => {
    setBusqueda("");
    setRubroFiltro("");
    setPagina(1);
  };

  const alternarOrden = (campo) => {
    setPagina(1);

    if (ordenCampo === campo) {
      setOrdenDireccion(ordenDireccion === "asc" ? "desc" : "asc");
    } else {
      setOrdenCampo(campo);
      setOrdenDireccion("asc");
    }
  };

  return (
    <Paper>
      {/* ============================== */}
      {/* Formulario */}
      {/* ============================== */}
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

      {/* ============================== */}
      {/* Listado */}
      {/* ============================== */}
      <Box sx={{ p: 3, mb: 5 }}>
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

          <Grid item xs={12} sm={3}>
            <Button variant="outlined" onClick={exportarExcel} fullWidth>
              Exportar a Excel
            </Button>
          </Grid>
        </Grid>

        <Typography variant="body2" mt={1} mb={2}>
          Mostrando {productos.length} de {total} producto(s)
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
  autoHideDuration={4000}
  onClose={() => setMensaje("")}
>
  <Alert
    severity={tipoMensaje}
    onClose={() => setMensaje("")}
  >
    {mensaje}
  </Alert>
</Snackbar>

    </Paper>
  );
};

export default AltaProducto;
