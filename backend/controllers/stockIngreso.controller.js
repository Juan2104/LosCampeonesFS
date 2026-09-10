const { StockIngreso, StockIngresoDetalle, Stock } = require('../models');
const { Op } = require('sequelize');

const crearIngresoConDetalles = async (req, res) => {
  const {
    fecha,
    nrocomprobante,
    nroordenproveedor,
    proveedornombre,
    preciototal,
    usuario,
    detalles
  } = req.body;

  const t = await StockIngreso.sequelize.transaction();

  try {
    // 1. Crear cabecera
    const ingreso = await StockIngreso.create({
      fecha,
      nrocomprobante,
      nroordenproveedor,
      proveedornombre,
      preciototal,
      fechaalta: new Date(),
      fechaedicion: new Date(),
      usuarioalta: usuario,
      usuarioedicion: usuario
    }, { transaction: t });

    // 2. Insertar detalles
    let idlinea = 1;
    for (const detalle of detalles) {
      await StockIngresoDetalle.create({
        ingresoid: ingreso.id,
        idlinea,
        productoid: detalle.productoid,
        descripcion: detalle.descripcion,
        cantidad: detalle.cantidad,
        costounitario: detalle.costounitario,
        fechavencimiento: detalle.fechavencimiento || null,
        fechaalta: new Date(),
        fechaedicion: new Date(),
        usuarioalta: usuario,
        usuarioedicion: usuario
      }, { transaction: t });

      idlinea++;

      // 3. Actualizar stock
      const [stock, creado] = await Stock.findOrCreate({
        where: {
          productoid: detalle.productoid,
          fechavencimiento: detalle.fechavencimiento || null
        },
        defaults: {
          descripcion: detalle.descripcion,
          codigo: detalle.codigo,
          cantidad: detalle.cantidad,
          fechaalta: new Date(),
          fechaedicion: new Date(),
          usuarioalta: usuario,
          usuarioedicion: usuario
        },
        transaction: t
      });

      if (!creado) {
        stock.cantidad += detalle.cantidad;
        stock.fechaedicion = new Date();
        stock.usuarioedicion = usuario;
        await stock.save({ transaction: t });
      }
    }

    await t.commit();

    return res.status(201).json({
      message: 'Ingreso registrado correctamente',
      ingresoId: ingreso.id
    });

  } catch (error) {
    await t.rollback();
    console.error('❌ Error al crear ingreso:', error);
    return res.status(500).json({ error: 'Error al registrar el ingreso' });
  }
};



const obtenerIngresoConDetalles = async (req, res) => {
  const { id } = req.params;

  try {
    const ingreso = await StockIngreso.findByPk(id, {
      include: [
        {
          model: StockIngresoDetalle,
          as: 'detalles',
          order: [['idlinea', 'ASC']]
        }
      ]
    });

    if (!ingreso) {
      return res.status(404).json({ error: 'Ingreso no encontrado' });
    }

    return res.json(ingreso);

  } catch (error) {
    console.error('❌ Error al obtener ingreso:', error);
    return res.status(500).json({ error: 'Error al consultar ingreso' });
  }
};


const listarIngresos = async (req, res) => {
  const {
    proveedornombre,
    fechaDesde,
    fechaHasta,
    page = 1,
    limit = 10
  } = req.query;

  const offset = (parseInt(page) - 1) * parseInt(limit);
  const where = {};

  // 🔍 Filtro por proveedor
  if (proveedornombre) {
    where.proveedornombre = {
      [Op.like]: `%${proveedornombre}%`
    };
  }

  // 📅 Filtro por rango de fechas (fechaalta)
  if (fechaDesde || fechaHasta) {
    where.fechaalta = {};
    if (fechaDesde) where.fechaalta[Op.gte] = fechaDesde;
    if (fechaHasta) where.fechaalta[Op.lte] = `${fechaHasta} 23:59:59`;
  }

  try {
    const { count, rows } = await StockIngreso.findAndCountAll({
      where,
      limit: parseInt(limit),
      offset,
      order: [
        ['fechaalta', 'DESC'], // 🔥 CLAVE
        ['id', 'DESC']
      ],
      include: [
        {
          model: StockIngresoDetalle,
          as: 'detalles',
          attributes: [] // ⚠️ no traer detalle en listado (performance)
        }
      ],
      distinct: true
    });

    return res.json({
      total: count,
      page: parseInt(page),
      perPage: parseInt(limit),
      ingresos: rows
    });

  } catch (error) {
    console.error('❌ Error al listar ingresos:', error);
    return res.status(500).json({ error: 'Error al listar ingresos' });
  }
};



module.exports = {
  crearIngresoConDetalles,
  obtenerIngresoConDetalles,
  listarIngresos
};
