// controllers/arqueo.controller.js
const { ArqueoCaja, Venta, VentaPago } = require('../models');
const { Op } = require('sequelize');
const moment = require('moment');

const registrarArqueo = async (req, res) => {
  try {
    const { usuario, declaradoEfectivo, declaradoMercadoPago, observacion } = req.body;

    if (declaroInvalido(declaradoEfectivo, declaradoMercadoPago, usuario)) {
      return res.status(400).json({ message: "Datos inválidos." });
    }

    const hoyInicio = moment().startOf("day").toDate();
    const hoyFin = moment().endOf("day").toDate();

    // 🔹 Buscar pagos reales del día (desde ventapagos)
    const pagos = await VentaPago.findAll({
      include: [
        {
          model: Venta,
          as: "venta",
          attributes: [],
          where: {
            fecha: { [Op.between]: [hoyInicio, hoyFin] },
          },
        },
      ],
      raw: true,
    });

    // 🔹 Calcular totales reales por método
    let calculadoEfectivo = 0;
    let calculadoMercadoPago = 0;

    if (pagos.length > 0) {
      pagos.forEach((p) => {
        if (p.metodo === "efectivo") calculadoEfectivo += Number(p.monto);
        if (p.metodo === "mercadolibre") calculadoMercadoPago += Number(p.monto);
      });
    } else {
      // 🔸 Fallback: si aún no existen registros en ventapagos, usa el campo metodopago de venta
      const ventas = await Venta.findAll({
        where: { fecha: { [Op.between]: [hoyInicio, hoyFin] } },
      });

      calculadoEfectivo = ventas
        .filter((v) => v.metodopago === "efectivo")
        .reduce((acc, v) => acc + v.preciototal, 0);

      calculadoMercadoPago = ventas
        .filter((v) => v.metodopago === "mercadolibre")
        .reduce((acc, v) => acc + v.preciototal, 0);
    }

    // 🔹 Calcular diferencias
    const diferenciaEfectivo = Number(declaradoEfectivo) - calculadoEfectivo;
    const diferenciaMercadoPago =
      Number(declaradoMercadoPago) - calculadoMercadoPago;

    // 🔹 Guardar arqueo
    const arqueo = await ArqueoCaja.create({
      usuario,
      declaradoEfectivo,
      declaradoMercadoPago,
      calculadoEfectivo,
      calculadoMercadoPago,
      diferenciaEfectivo,
      diferenciaMercadoPago,
      observacion,
      fecha: new Date(),
    });

    res.status(201).json(arqueo);
  } catch (error) {
    console.error("❌ Error registrando arqueo:", error);
    res.status(500).json({ message: "Error interno al registrar arqueo." });
  }
};

const declaroInvalido = (efectivo, mp, usuario) => {
  return (
    efectivo === undefined ||
    mp === undefined ||
    usuario === undefined ||
    isNaN(efectivo) ||
    isNaN(mp)
  );
};

module.exports = { registrarArqueo };


// controllers/arqueo.controller.js
const listarArqueos = async (req, res) => {
  try {
    const arqueos = await ArqueoCaja.findAll({
      order: [['Fecha', 'DESC']]
    });
    res.json(arqueos);
  } catch (error) {
    console.error('Error listando arqueos:', error);
    res.status(500).json({ message: 'Error interno al listar arqueos.' });
  }
};

module.exports = { registrarArqueo, listarArqueos };