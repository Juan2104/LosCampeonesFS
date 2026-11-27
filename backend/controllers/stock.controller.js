const { Op, fn, col, literal } = require('sequelize');
const db = require('../models');

const { Stock, Producto, MovimientoStock, StockIngresoDetalle,
  StockIngreso,
  VentaDetalle,
  Venta } = require('../models');
const listarStock = async (req, res) => {
  const { descripcion, page = 1, limit = 10 } = req.query;

  const offset = (parseInt(page) - 1) * parseInt(limit);
  let where = {};

  if (descripcion) {
    where = {
      [Op.or]: [
        { descripcion: { [Op.like]: `%${descripcion}%` } },
        { codigo: { [Op.like]: `%${descripcion}%` } }
      ]
    };
  }

  try {
    const { count, rows } = await Stock.findAndCountAll({
      where,
      limit: parseInt(limit),
      offset,
      order: [
        ["descripcion", "ASC"],
        ["fechavencimiento", "ASC"]
      ]
    });

    return res.json({
      total: count,
      page: parseInt(page),
      perPage: parseInt(limit),
      stock: rows
    });

  } catch (error) {
    console.error("❌ Error al listar stock:", error);
    return res.status(500).json({ error: "Error al listar stock" });
  }
};


/*
const listarStockAgrupado = async (req, res) => {
  const { descripcion } = req.query;

  try {
    const whereProducto = {};

    if (descripcion) {
      whereProducto.descripcion = {
        [Op.like]: `%${descripcion}%`
      };
    }

    const stockAgrupado = await Stock.findAll({
      attributes: [
        'productoid',
        [fn('SUM', col('cantidad')), 'cantidad']
      ],
      include: [{
        model: Producto,
        as: 'producto',
        attributes: ['codigo_producto', 'descripcion', 'precio'],
        where: whereProducto
      }],
      group: ['productoid', 'producto.id', 'producto.codigo_producto', 'producto.descripcion', 'producto.precio'],
      order: [[{ model: Producto, as: 'producto' }, 'descripcion', 'ASC']]
    });

    // Formatear el resultado para que coincida con el formato deseado
    const resultado = stockAgrupado.map(item => ({
      productoid: item.productoid,
      codigo: item.producto.codigo_producto,
      descripcion: item.producto.descripcion,
      cantidad: Number(item.get('cantidad')), // convertir de string a número
      precio: item.producto.precio
    }));

    return res.json(resultado);

  } catch (error) {
    console.error('❌ Error al listar stock agrupado:', error);
    return res.status(500).json({ error: 'Error al listar stock agrupado' });
  }
};
*/

const listarStockAgrupado = async (req, res) => {
  const { descripcion } = req.query;

  try {
    const whereProducto = {};

    if (descripcion) {
      whereProducto.descripcion = {
        [Op.like]: `%${descripcion}%`
      };
    }

    // ============================================
    // 1️⃣ Productos que tienen stock físico
    // ============================================
    const stockAgrupado = await Stock.findAll({
      attributes: [
        "productoid",
        [fn("SUM", col("cantidad")), "cantidad"]
      ],
      include: [{
        model: Producto,
        as: "producto",
        attributes: ["codigo_producto", "descripcion", "precio", "esbalanza"],
        where: whereProducto
      }],
      group: [
        "productoid",
        "producto.id",
        "producto.codigo_producto",
        "producto.descripcion",
        "producto.precio",
        "producto.esbalanza"
      ],
      order: [[{ model: Producto, as: "producto" }, "descripcion", "ASC"]]
    });

    const stockFormateado = stockAgrupado.map(item => ({
      productoid: item.productoid,
      codigo: item.producto.codigo_producto,
      descripcion: item.producto.descripcion,
      cantidad: Number(item.get("cantidad")),
      precio: item.producto.precio,
      esbalanza: item.producto.esbalanza
    }));

    // ============================================
    // 2️⃣ Productos de balanza SIN stock físico
    // ============================================
    const idsConStock = stockFormateado.map(p => p.productoid);

    const productosBalanza = await Producto.findAll({
      where: {
        esbalanza: true,
        id: { [Op.notIn]: idsConStock },
        ...(descripcion && {
          descripcion: { [Op.like]: `%${descripcion}%` }
        })
      },
      attributes: ["id", "codigo_producto", "descripcion", "precio", "esbalanza"]
    });

    const balanzaFormateado = productosBalanza.map(item => ({
      productoid: item.id,
      codigo: item.codigo_producto,
      descripcion: item.descripcion,
      cantidad: 0,                // 🔥 IMPORTANTE: siempre 0 stock
      precio: item.precio,
      esbalanza: true
    }));

    // ============================================
    // 3️⃣ Unificamos ambos resultados
    // ============================================
    const resultado = [...stockFormateado, ...balanzaFormateado];

    return res.json(resultado);

  } catch (error) {
    console.error("❌ Error al listar stock agrupado:", error);
    return res.status(500).json({ error: "Error al listar stock agrupado" });
  }
};


const ajustarStock = async (req, res) => {
  const { productoid, stockid, observacion, fechavencimiento } = req.body;
  const cantidad = Number(req.body.cantidad);
  // El usuario sale del token (el frontend manda "juan" fijo por defecto).
  const usuario = req.user?.username || req.body.usuario;

  if (!productoid || !usuario) {
    return res.status(400).json({ message: 'Faltan datos obligatorios.' });
  }

  if (!Number.isInteger(cantidad) || cantidad === 0) {
    return res.status(400).json({ message: 'La cantidad debe ser un número entero distinto de 0.' });
  }

  const t = await db.sequelize.transaction();

  try {
    let stock;

    if (stockid) {
      // 🔁 Ajustar lote existente (bloqueando la fila para no pisar ventas
      // o ingresos simultáneos)
      stock = await Stock.findByPk(stockid, { transaction: t, lock: t.LOCK.UPDATE });

      if (!stock || Number(stock.productoid) !== Number(productoid)) {
        await t.rollback();
        return res.status(404).json({ message: 'Lote de stock no encontrado.' });
      }

      if (stock.cantidad + cantidad < 0) {
        await t.rollback();
        return res.status(400).json({ message: 'El ajuste genera stock negativo.' });
      }

      await Stock.update(
        {
          cantidad: db.sequelize.literal(`cantidad + ${cantidad}`),
          fechaedicion: new Date(),
          usuarioedicion: usuario
        },
        { where: { id: stock.id }, transaction: t }
      );

    } else {
      // ➕ Crear nuevo lote
      if (cantidad < 1) {
        await t.rollback();
        return res.status(400).json({ message: 'La cantidad debe ser mayor a 0 para crear nuevo stock.' });
      }

      const producto = await db.Producto.findByPk(productoid, { transaction: t });

      if (!producto) {
        await t.rollback();
        return res.status(404).json({ message: 'Producto no encontrado.' });
      }

      stock = await Stock.create({
        productoid,
        codigo: producto.codigo_producto,
        descripcion: producto.descripcion,
        cantidad,
        fechavencimiento: fechavencimiento || null,
        fechaalta: new Date(),
        fechaedicion: new Date(),
        usuarioalta: usuario,
        usuarioedicion: usuario
      }, { transaction: t });
    }

    // 📝 Registrar movimiento
    await db.MovimientoStock.create({
      productoid,
      cantidad,
      tipo: 'Ajuste',
      referencia: stockid ? `StockID:${stockid}` : `Nuevo`,
      observacion,
      usuario
    }, { transaction: t });

    await t.commit();
    return res.json({ message: '✅ Ajuste registrado correctamente.' });

  } catch (error) {
    await t.rollback();
    console.error('❌ Error en ajuste de stock:', error);
    return res.status(500).json({ message: 'Error al ajustar stock.' });
  }
};


const obtenerStockPorProducto = async (req, res) => {
  const { id } = req.params;

  try {
    const lotes = await Stock.findAll({
      where: {
        productoid: id
      },
      attributes: ['id', 'productoid', 'cantidad', 'fechavencimiento'],
      order: [
        [db.sequelize.literal('fechavencimiento IS NULL'), 'ASC'],
        ['fechavencimiento', 'ASC']
      ]
    });

    res.json(lotes);
  } catch (error) {
    console.error("❌ Error al obtener lotes del producto:", error);
    res.status(500).json({ message: "Error interno" });
  }
};



const getProximosAVencer = async (req, res) => {
  try {
    const hoy = new Date();
    const dentroDe7Dias = new Date();
    dentroDe7Dias.setDate(hoy.getDate() + 7);

    const proximos = await Stock.findAll({
      where: {
        fechavencimiento: {
          [Op.gte]: hoy,             // mayor o igual a hoy
          [Op.lte]: dentroDe7Dias    // menor o igual a hoy + 7
        }
      },
      order: [["fechavencimiento", "ASC"]], // orden por fecha de vencimiento
    });

    res.json(proximos);
  } catch (error) {
    console.error("Error al obtener productos próximos a vencer:", error);
    res.status(500).json({ error: "Error interno del servidor" });
  }
};

const getVencidos = async (req, res) => {
  try {
    const hoy = new Date();

    const vencidos = await Stock.findAll({
      where: {
        fechavencimiento: {
          [Op.lt]: hoy
        }
      },
      order: [["fechavencimiento", "ASC"]],
    });

    res.json(vencidos);
  } catch (error) {
    console.error("Error al obtener productos vencidos:", error);
    res.status(500).json({ error: "Error interno del servidor" });
  }
};

const getHistorialStockPorCodigo = async (req, res) => {
  const { codigo_producto } = req.params;

  try {
    // ====================================================
    // 1️⃣ Producto
    // ====================================================
    const producto = await Producto.findOne({
      where: { codigo_producto }
    });

    if (!producto) {
      return res.status(404).json({ message: 'Producto no encontrado' });
    }

    // ====================================================
    // 2️⃣ Stock actual (SUM de stock físico)
    // ====================================================
    const stockActual = await Stock.sum('cantidad', {
      where: { productoid: producto.id }
    }) || 0;

    // ====================================================
    // 3️⃣ INGRESOS
    // ====================================================
    const ingresos = await StockIngresoDetalle.findAll({
      where: { productoid: producto.id },
      include: [{
        model: StockIngreso,
        as: 'ingreso',
        attributes: ['fechaalta', 'nrocomprobante', 'usuarioalta']
      }]
    });

    const ingresosMap = ingresos.map(i => ({
      fechaHora: i.ingreso.fechaalta,
      tipo: 'Ingreso',
      cantidad: i.cantidad,
      usuario: i.ingreso.usuarioalta,
      codigoReferencia: i.ingreso.nrocomprobante
    }));

    // ====================================================
    // 4️⃣ VENTAS
    // ====================================================
    const ventas = await VentaDetalle.findAll({
      where: { productoid: producto.id },
      include: [{
        model: Venta,
        as: 'venta',
        attributes: ['id', 'fechaalta', 'usuarioalta']
      }]
    });

    const ventasMap = ventas.map(v => ({
      fechaHora: v.venta.fechaalta,
      tipo: 'Venta',
      cantidad: -v.cantidad, // 🔴 egreso
      usuario: v.venta.usuarioalta,
      codigoReferencia: `Venta #${v.venta.id}`
    }));

    // ====================================================
    // 5️⃣ AJUSTES
    // ====================================================
    const ajustes = await MovimientoStock.findAll({
      where: { productoid: producto.id }
    });

    const ajustesMap = ajustes.map(a => ({
      fechaHora: a.fecha,
      tipo: 'Ajuste',
      cantidad: a.cantidad,
      usuario: a.usuario,
      codigoReferencia: a.referencia || a.observacion
    }));

    // ====================================================
    // 6️⃣ UNIFICAR + ORDENAR
    // ====================================================
    const movimientosOrdenados = [
      ...ingresosMap,
      ...ventasMap,
      ...ajustesMap
    ].sort((a, b) => new Date(a.fechaHora) - new Date(b.fechaHora));

    // ====================================================
    // 7️⃣ CALCULAR STOCK HISTÓRICO
    // ====================================================
    let stock = 0;

    const historial = movimientosOrdenados.map(m => {
      stock += m.cantidad;

      return {
        fechaHora: m.fechaHora,
        tipo: m.tipo,
        cantidad: m.cantidad,
        stock,
        usuario: m.usuario,
        codigoReferencia: m.codigoReferencia
      };
    });

    // ====================================================
    // 8️⃣ RESPUESTA FINAL
    // ====================================================
    return res.json({
      producto: {
        codigo: producto.codigo_producto,
        descripcion: producto.descripcion,
        stockActual
      },
      historial
    });

  } catch (error) {
    console.error('❌ Error historial stock:', error);
    return res.status(500).json({ message: 'Error al obtener historial' });
  }
};



module.exports = { listarStock, listarStockAgrupado, ajustarStock, obtenerStockPorProducto, getProximosAVencer, getVencidos, getHistorialStockPorCodigo};
