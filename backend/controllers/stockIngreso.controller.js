const { StockIngreso, StockIngresoDetalle, Stock } = require('../models');
const { Op } = require('sequelize');

// Ventana en la que un ingreso idéntico se considera duplicado (doble click,
// reintento del navegador, etc.).
const VENTANA_DUPLICADO_MS = 30 * 1000;

// Firmas de ingresos en curso o recién confirmados. Node procesa de a un
// request por vez el código sincrónico, así que chequear y registrar la firma
// antes del primer await evita que dos requests simultáneos pasen juntos.
const ingresosRecientes = new Map();

const firmaIngreso = (usuario, nrocomprobante, detalles) => {
  const lineas = detalles
    .map((d) => `${d.productoid}|${d.cantidad}|${d.fechavencimiento || ''}`)
    .sort()
    .join(';');
  return `${usuario}#${nrocomprobante || ''}#${lineas}`;
};

const limpiarIngresosRecientes = () => {
  const ahora = Date.now();
  for (const [firma, ts] of ingresosRecientes) {
    if (ahora - ts > VENTANA_DUPLICADO_MS) ingresosRecientes.delete(firma);
  }
};

const crearIngresoConDetalles = async (req, res) => {
  const {
    fecha,
    nrocomprobante,
    nroordenproveedor,
    proveedornombre,
    preciototal,
    detalles
  } = req.body;
  // El usuario sale del token, no del body (el frontend mandaba "juan" fijo).
  const usuario = req.user?.username || req.body.usuario;

  // -------------------------------
  // Validaciones
  // -------------------------------
  if (!Array.isArray(detalles) || detalles.length === 0) {
    return res.status(400).json({ error: 'El ingreso no tiene productos.' });
  }

  for (const d of detalles) {
    d.cantidad = Number(d.cantidad);
    if (!d.productoid || !Number.isInteger(d.cantidad) || d.cantidad <= 0) {
      return res.status(400).json({
        error: `Cantidad inválida para el producto ${d.descripcion || d.productoid}.`
      });
    }
  }

  // -------------------------------
  // Anti-duplicado (doble click)
  // -------------------------------
  limpiarIngresosRecientes();
  const firma = firmaIngreso(usuario, nrocomprobante, detalles);
  if (ingresosRecientes.has(firma)) {
    return res.status(409).json({
      error: 'Este ingreso ya fue registrado hace instantes. Verificá en Consulta de Ingresos antes de volver a cargarlo.'
    });
  }
  ingresosRecientes.set(firma, Date.now());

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
      // Se bloquea la fila (FOR UPDATE) y se suma en la base
      // (cantidad = cantidad + N). Antes se leía sin bloqueo y se escribía un
      // valor absoluto, por lo que un ingreso o venta simultáneo se pisaba.
      const stock = await Stock.findOne({
        where: {
          productoid: detalle.productoid,
          fechavencimiento: detalle.fechavencimiento || null
        },
        transaction: t,
        lock: t.LOCK.UPDATE
      });

      if (stock) {
        await Stock.update(
          {
            cantidad: Stock.sequelize.literal(`cantidad + ${detalle.cantidad}`),
            fechaedicion: new Date(),
            usuarioedicion: usuario
          },
          { where: { id: stock.id }, transaction: t }
        );
      } else {
        await Stock.create({
          productoid: detalle.productoid,
          fechavencimiento: detalle.fechavencimiento || null,
          descripcion: detalle.descripcion,
          codigo: detalle.codigo,
          cantidad: detalle.cantidad,
          fechaalta: new Date(),
          fechaedicion: new Date(),
          usuarioalta: usuario,
          usuarioedicion: usuario
        }, { transaction: t });
      }
    }

    await t.commit();

    return res.status(201).json({
      message: 'Ingreso registrado correctamente',
      ingresoId: ingreso.id
    });

  } catch (error) {
    await t.rollback();
    // Si falló, se permite reintentar enseguida.
    ingresosRecientes.delete(firma);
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
