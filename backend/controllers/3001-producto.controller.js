const db = require('../models');
const Producto = db.Producto;
const Rubro = db.Rubro;
const { Op } = require("sequelize");

const getProductos = async (req, res) => {
  try {
    const {
      search = "",
      rubro = "",
      page = 1,
      limit = 10,
      sort = "codigo_producto",
      direction = "asc",
    } = req.query;

    const where = {};

    // 🔹 Filtro por búsqueda (en codigo o descripcion)
    if (search) {
      where[Op.or] = [
        { codigo_producto: { [Op.like]: `%${search}%` } },        // <-- usa "codigo"
        { descripcion: { [Op.like]: `%${search}%` } }
      ];
    }

    // 🔹 Filtro por rubro
    if (rubro) {
      where.idrubro = rubro;   // <-- usa "idrubro"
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


const createProducto = async (req, res) => {
  try {
    const { codigo_producto, descripcion, precio, idrubro, usuario_alta } = req.body;

    const nuevoProducto = await Producto.create({
      codigo_producto,
      descripcion,
      precio,
      idrubro,
      usuario_alta,
      fecha_alta: new Date(),
      fecha_edicion: new Date()
    });

    res.status(201).json(nuevoProducto);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

const updateProducto = async (req, res) => {
  const { id } = req.params;
  const { codigo_producto, descripcion, precio, idrubro, usuario_edicion } = req.body;

  try {
    const producto = await Producto.findByPk(id);

    if (!producto) {
      return res.status(404).json({ error: 'Producto no encontrado' });
    }

    await producto.update({
      codigo_producto,
      descripcion,
      precio,
      idrubro,
      usuario_edicion,
      fecha_edicion: new Date()
    });

    res.json({ message: 'Producto actualizado correctamente', producto });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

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
    res.status(500).json({ error: error.message });
  }
};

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
    res.status(500).json({ error: error.message });
  }
};


module.exports = {
  getProductos,
  createProducto,
  updateProducto,
  deleteProducto,
  getProductoPorCodigo
};
