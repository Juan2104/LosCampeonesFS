const { Op, fn, col, literal } = require('sequelize');
const moment = require('moment');
const db = require('../models');

const {
  Venta,
  VentaDetalle,
  VentaPago,
  Producto,
  Rubro,
  Stock,
} = db;

// A partir de esta cantidad (sumando todos los lotes) un producto se
// considera "stock bajo" para la alerta del panel.
const UMBRAL_STOCK_BAJO = 3;

const obtenerResumen = async (req, res) => {
  try {
    const dias = Math.min(Math.max(parseInt(req.query.dias, 10) || 7, 1), 90);

    const hasta = moment().endOf('day');
    const desde = moment().subtract(dias - 1, 'days').startOf('day');
    const hastaStr = hasta.format('YYYY-MM-DD');
    const desdeStr = desde.format('YYYY-MM-DD');

    // Período inmediatamente anterior, de igual duración, para comparar.
    const hastaAnteriorStr = moment(desde).subtract(1, 'days').format('YYYY-MM-DD');
    const desdeAnteriorStr = moment(desde).subtract(dias, 'days').format('YYYY-MM-DD');

    const rangoFecha = { [Op.between]: [desdeStr, hastaStr] };

    // ============================================
    // 1) KPIs del período + comparación
    // ============================================
    const ventasPeriodo = await Venta.findAll({
      where: { fecha: rangoFecha },
      attributes: ['id', 'preciototal'],
      raw: true,
    });

    const cantidadVentas = ventasPeriodo.length;
    const montoTotal = ventasPeriodo.reduce((acc, v) => acc + Number(v.preciototal), 0);
    const ticketPromedio = cantidadVentas ? montoTotal / cantidadVentas : 0;

    const unidadesVendidas =
      (await VentaDetalle.sum('cantidad', {
        include: [
          {
            model: Venta,
            as: 'venta',
            attributes: [],
            where: { fecha: rangoFecha },
          },
        ],
      })) || 0;

    const montoAnterior =
      (await Venta.sum('preciototal', {
        where: { fecha: { [Op.between]: [desdeAnteriorStr, hastaAnteriorStr] } },
      })) || 0;

    let variacionMontoPct = null;
    if (montoAnterior > 0) {
      variacionMontoPct = ((montoTotal - montoAnterior) / montoAnterior) * 100;
    } else if (montoTotal > 0) {
      variacionMontoPct = 100;
    }

    // ============================================
    // 2) Serie diaria de ventas (monto y cantidad)
    // ============================================
    const serieRaw = await Venta.findAll({
      attributes: [
        'fecha',
        [fn('SUM', col('preciototal')), 'monto'],
        [fn('COUNT', col('id')), 'cantidad'],
      ],
      where: { fecha: rangoFecha },
      group: ['fecha'],
      raw: true,
    });

    const serieMap = new Map(
      serieRaw.map((r) => [moment(r.fecha).format('YYYY-MM-DD'), r])
    );

    const serieDiaria = [];
    for (let i = 0; i < dias; i++) {
      const d = moment(desde).add(i, 'days');
      const key = d.format('YYYY-MM-DD');
      const r = serieMap.get(key);
      serieDiaria.push({
        fecha: d.format('DD/MM'),
        monto: r ? Number(r.monto) : 0,
        cantidadVentas: r ? Number(r.cantidad) : 0,
      });
    }

    // ============================================
    // 3) Ventas por método de pago
    // ============================================
    const pagosRaw = await VentaPago.findAll({
      attributes: ['metodo', [fn('SUM', col('monto')), 'monto']],
      include: [
        {
          model: Venta,
          as: 'venta',
          attributes: [],
          where: { fecha: rangoFecha },
        },
      ],
      group: ['metodo'],
      raw: true,
    });

    const totalPagos = pagosRaw.reduce((acc, p) => acc + Number(p.monto), 0);
    const etiquetaMetodo = {
      efectivo: 'Efectivo',
      mercadolibre: 'Transferencia / MercadoLibre',
    };

    const porMetodoPago = pagosRaw
      .map((p) => ({
        metodo: etiquetaMetodo[p.metodo] || p.metodo,
        monto: Number(p.monto),
        porcentaje: totalPagos ? (Number(p.monto) / totalPagos) * 100 : 0,
      }))
      .sort((a, b) => b.monto - a.monto);

    // ============================================
    // 4) Top 10 productos más vendidos (por monto)
    // ============================================
    const topRaw = await VentaDetalle.findAll({
      attributes: [
        'productoid',
        [fn('SUM', col('VentaDetalle.cantidad')), 'cantidad'],
        [fn('SUM', col('VentaDetalle.preciototal')), 'monto'],
      ],
      include: [
        {
          model: Venta,
          as: 'venta',
          attributes: [],
          where: { fecha: rangoFecha },
        },
        {
          model: Producto,
          as: 'producto',
          attributes: ['codigo_producto', 'descripcion'],
        },
      ],
      group: ['productoid', 'producto.id', 'producto.codigo_producto', 'producto.descripcion'],
      order: [[literal('monto'), 'DESC']],
      limit: 10,
      raw: true,
    });

    const topProductos = topRaw.map((r) => ({
      productoid: r.productoid,
      codigo: r['producto.codigo_producto'],
      descripcion: r['producto.descripcion'],
      cantidad: Number(r.cantidad),
      monto: Number(r.monto),
    }));

    // ============================================
    // 5) Ventas por rubro
    // ============================================
    const rubroRaw = await VentaDetalle.findAll({
      attributes: [
        [literal('`producto->rubro`.`descripcion`'), 'rubro'],
        [fn('SUM', col('VentaDetalle.preciototal')), 'monto'],
      ],
      include: [
        {
          model: Venta,
          as: 'venta',
          attributes: [],
          where: { fecha: rangoFecha },
        },
        {
          model: Producto,
          as: 'producto',
          attributes: [],
          include: [{ model: Rubro, as: 'rubro', attributes: [] }],
        },
      ],
      group: ['producto->rubro.id', 'producto->rubro.descripcion'],
      order: [[literal('monto'), 'DESC']],
      raw: true,
    });

    const porRubro = rubroRaw.map((r) => ({
      rubro: r.rubro || 'Sin rubro',
      monto: Number(r.monto),
    }));

    // ============================================
    // 6) Alertas rápidas de stock
    // ============================================
    const hoyDate = moment().startOf('day').toDate();
    const en7Dias = moment().add(7, 'days').endOf('day').toDate();

    const vencidos = await Stock.count({
      where: { fechavencimiento: { [Op.lt]: hoyDate } },
    });

    const proximosAVencer = await Stock.count({
      where: { fechavencimiento: { [Op.between]: [hoyDate, en7Dias] } },
    });

    const stockPorProducto = await Stock.findAll({
      attributes: ['productoid', [fn('SUM', col('cantidad')), 'total']],
      group: ['productoid'],
      raw: true,
    });

    const stockBajo = stockPorProducto.filter(
      (p) => Number(p.total) > 0 && Number(p.total) <= UMBRAL_STOCK_BAJO
    ).length;

    // ============================================
    // Respuesta
    // ============================================
    return res.json({
      periodo: { desde: desdeStr, hasta: hastaStr, dias },
      kpis: {
        montoTotal,
        cantidadVentas,
        unidadesVendidas: Number(unidadesVendidas),
        ticketPromedio,
        variacionMontoPct,
      },
      serieDiaria,
      porMetodoPago,
      topProductos,
      porRubro,
      alertas: { vencidos, proximosAVencer, stockBajo },
    });
  } catch (error) {
    console.error('Error en informe resumen:', error);
    res.status(500).json({ message: 'Error al generar resumen de informes.' });
  }
};

module.exports = { obtenerResumen };
