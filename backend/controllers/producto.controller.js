const db = require('../models');
const Producto = db.Producto;
const Rubro = db.Rubro;
const Stock = db.Stock;
const { Op } = require("sequelize");




// =======================================================
// 🔵 GET PRODUCTOS (listado con filtros y paginación)
// =======================================================
const getProductos = async (req, res) => {
  try {
    const {
      search = "",
      rubro = "",
      page = 1,
      limit = 20,
      sort = "fecha_edicion",
      direction = "desc",
    } = req.query;

    const where = {};

    // 🔍 Filtro por búsqueda
    if (search) {
      where[Op.or] = [
        { codigo_producto: { [Op.like]: `%${search}%` } },
        { descripcion: { [Op.like]: `%${search}%` } }
      ];
    }

    // 🔍 Filtro por rubro
    if (rubro) {
      where.idrubro = rubro;
    }

    const offset = (parseInt(page) - 1) * parseInt(limit);

    const { rows: productos, count } = await Producto.findAndCountAll({
      where,
      include: [{ model: Rubro, as: "rubro" }],
      order: [[sort, direction.toUpperCase()]],
      limit: parseInt(limit),
      offset,
    });

    res.json({
      productos,
      total: count,
      totalPages: Math.ceil(count / limit),
      currentPage: parseInt(page),
    });
  } catch (error) {
    console.error("Error al obtener productos:", error);
    res.status(500).json({ error: error.message });
  }
};

// =======================================================
// 🔵 CREAR PRODUCTO (sin permitir código repetido)
// =======================================================
const createProducto = async (req, res) => {
  try {
    const { 
      codigo_producto, 
      descripcion, 
      precio, 
      idrubro, 
      usuario_alta,
      esBalanza = false
    } = req.body;

    // 🔎 Verificar si ya existe el código
    const existe = await Producto.findOne({
      where: { codigo_producto }
    });

    if (existe) {
      return res.status(400).json({
        error: "Ya existe un producto con ese código"
      });
    }

    const nuevoProducto = await Producto.create({
      codigo_producto,
      descripcion,
      precio,
      idrubro,
      esBalanza,
      usuario_alta,
      fecha_alta: new Date(),
      fecha_edicion: new Date()
    });

    res.status(201).json(nuevoProducto);

  } catch (error) {
    console.error("Error al crear producto:", error);
    res.status(400).json({ error: error.message });
  }
};
// =======================================================
// 🔵 ACTUALIZAR PRODUCTO (sin permitir código repetido)
// =======================================================
const updateProducto = async (req, res) => {
  const { id } = req.params;

  const { 
    codigo_producto, 
    descripcion, 
    precio, 
    idrubro, 
    usuario_edicion,
    esBalanza = false
  } = req.body;

  try {
    const producto = await Producto.findByPk(id);

    if (!producto) {
      return res.status(404).json({ error: "Producto no encontrado" });
    }

    // 🔎 Verificar que no exista OTRO con el mismo código
    const existe = await Producto.findOne({
      where: {
        codigo_producto,
        id: { [Op.ne]: id } // distinto al actual
      }
    });

    if (existe) {
      return res.status(400).json({
        error: "Ya existe otro producto con ese código"
      });
    }

    await producto.update({
      codigo_producto,
      descripcion,
      precio,
      idrubro,
      esBalanza,
      usuario_edicion,
      fecha_edicion: new Date()
    });

    res.json({
      message: "Producto actualizado correctamente",
      producto
    });

  } catch (error) {
    console.error("Error al actualizar producto:", error);
    res.status(400).json({ error: error.message });
  }
};

// =======================================================
// 🔵 ELIMINAR PRODUCTO
// =======================================================
const deleteProducto = async (req, res) => {
  const { id } = req.params;

  try {
    const producto = await Producto.findByPk(id);

    if (!producto) {
      return res.status(404).json({ error: 'Producto no encontrado' });
    }

    await producto.destroy();

    res.json({ message: 'Producto eliminado correctamente' });
  } catch (error) {
    console.error("Error al eliminar producto:", error);
    res.status(500).json({ error: error.message });
  }
};


// =======================================================
// 🔵 BUSCAR POR CÓDIGO (incluye esBalanza automáticamente)
// =======================================================
const getProductoPorCodigo = async (req, res) => {
  const { codigo } = req.params;

  try {
    const producto = await Producto.findOne({
      where: { codigo_producto: codigo },
      include: [{ model: Rubro, as: 'rubro' }]
    });

    if (!producto) {
      return res.status(404).json({ error: 'Producto no encontrado' });
    }

    res.json(producto);
  } catch (error) {
    console.error("Error al obtener producto por código:", error);
    res.status(500).json({ error: error.message });
  }
};


const getProductosConStock = async (req, res) => {
  try {
    const productos = await Producto.findAll();
    const stock = await Stock.findAll();

    // Combinar productos + stock
    const resultado = productos.map((prod) => {
      const entradas = stock.filter(s => s.productoid === prod.id);
      const cantidad = entradas.reduce((acc, s) => acc + s.cantidad, 0);

      return {
        productoid: prod.id,
        codigo: prod.codigo_producto,
        descripcion: prod.descripcion,
        precio: prod.precio,
        esBalanza: prod.esBalanza,
        cantidad        // stock total (0 si no tiene)
      };
    });

    res.json(resultado);
  } catch (error) {
    console.error("Error al obtener productos con stock:", error);
    res.status(500).json({ error: error.message });
  }
};

// =======================================================
// 🔵 EXPORTAMOS TODO
// =======================================================
module.exports = {
  getProductos,
  createProducto,
  updateProducto,
  deleteProducto,
  getProductoPorCodigo, 
  getProductosConStock
};
