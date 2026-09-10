const { StockIngreso, Venta, Stock, MovimientoStock, Producto, Rubro } = require('../models');
const { Op, fn, col, literal } = require('sequelize');
const moment = require('moment');

const obtenerResumen = async (req, res) => {
  try {
    const hoy = moment().startOf('day');
    const hace7Dias = moment(hoy).subtract(6, 'days');

    // 🔹 Totales simples
    const [ingresos, ventas, ajustes, stockTotal] = await Promise.all([
      StockIngreso.count(),
      Venta.count(),
      MovimientoStock.count({ where: { tipo: 'Ajuste' } }),
      Stock.sum('cantidad')
    ]);

    // 🔸 Movimientos últimos 7 días
    const movimientosIngresos = await StockIngreso.findAll({
      attributes: [
        [fn('DATE', col('fecha')), 'fecha'],
        [fn('COUNT', col('id')), 'ingresos']
      ],
      where: {
        fecha: {
          [Op.between]: [hace7Dias.format('YYYY-MM-DD'), hoy.format('YYYY-MM-DD')]
        }
      },
      group: ['fecha'],
      raw: true
    });

    const movimientosVentas = await Venta.findAll({
      attributes: [
        [fn('DATE', col('fecha')), 'fecha'],
        [fn('COUNT', col('id')), 'ventas']
      ],
      where: {
        fecha: {
          [Op.between]: [hace7Dias.format('YYYY-MM-DD'), hoy.format('YYYY-MM-DD')]
        }
      },
      group: ['fecha'],
      raw: true
    });

    const dias = [];
    for (let i = 0; i < 7; i++) {
      const fecha = moment(hace7Dias).add(i, 'days').format('YYYY-MM-DD');
      const item = {
        fecha: moment(fecha).format('DD/MM'),
        ingresos: 0,
        ventas: 0
      };

      const ingreso = movimientosIngresos.find(m => m.fecha === fecha);
      const venta = movimientosVentas.find(m => m.fecha === fecha);

      if (ingreso) item.ingresos = parseInt(ingreso.ingresos);
      if (venta) item.ventas = parseInt(venta.ventas);

      dias.push(item);
    }

    // 🧁 Distribución por rubro
    const rubros = await Stock.findAll({
      attributes: [
        [literal('`producto->rubro`.`descripcion`'), 'rubro'],
        [fn('SUM', col('cantidad')), 'cantidad']
      ],
      include: [{
        model: Producto,
        as: 'producto',
        attributes: [],
        include: [{
          model: Rubro,
          as: 'rubro',
          attributes: []
        }]
      }],
      group: ['producto->rubro.descripcion'],
      raw: true
    });

    res.json({
      ingresos,
      ventas,
      ajustes,
      stock: stockTotal || 0,
      movimientos: dias,
      rubros
    });

  } catch (error) {
    console.error('Error en informe resumen:', error);
    res.status(500).json({ message: 'Error al generar resumen de informes.' });
  }
};

module.exports = { obtenerResumen };
