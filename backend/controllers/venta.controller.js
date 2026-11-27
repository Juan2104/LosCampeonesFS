const { Sequelize, Op } = require("sequelize");
const db = require("../models");
const Venta = db.Venta;
const VentaDetalle = db.VentaDetalle;
const Stock = db.Stock;
const Producto = db.Producto;
const VentaPago = db.VentaPago;


/*
const crearVenta = async (req, res) => {
  const { fecha, metodopago, usuarioalta, detalles } = req.body;
  const t = await db.sequelize.transaction();

  try {
    if (!detalles || detalles.length === 0) {
      return res.status(400).json({ message: "La venta no tiene productos." });
    }

    const preciototal = detalles.reduce(
      (acc, item) => acc + item.preciototal,
      0
    );

    const nuevaVenta = await Venta.create(
      {
        fecha,
        metodopago,
        usuarioalta,
        preciototal,
        fechaalta: new Date(),
        fechaedicion: new Date(),
        usuarioedicion: usuarioalta,
      },
      { transaction: t }
    );

    const detallesConFK = detalles.map((det) => ({
      ...det,
      ventaid: nuevaVenta.id,
    }));

    await VentaDetalle.bulkCreate(detallesConFK, { transaction: t });

    // 🔁 Descontar stock físico por producto (FIFO) con bloqueo
    for (const item of detalles) {
      let cantidadRestante = item.cantidad;

      // Bloquear filas de stock durante la transacción
      const stockDisponible = await Stock.findAll({
        where: { productoid: item.productoid },
        order: [
          [Sequelize.literal("fechavencimiento IS NULL"), "ASC"],
          ["fechavencimiento", "ASC"],
        ],
        transaction: t,
        lock: t.LOCK.UPDATE,   // 🔒 BLOQUEA filas leídas
        skipLocked: true,      // 🔄 evita bloqueos entre sesiones
      });

      for (const stock of stockDisponible) {
        if (cantidadRestante <= 0) break;

        if (stock.cantidad >= cantidadRestante) {
          stock.cantidad -= cantidadRestante;
          await stock.save({ transaction: t });
          cantidadRestante = 0;
        } else {
          cantidadRestante -= stock.cantidad;
          stock.cantidad = 0;
          await stock.save({ transaction: t });
        }
      }

      if (cantidadRestante > 0) {
        throw new Error(
          `No hay stock suficiente para el producto con ID ${item.productoid}`
        );
      }
    }

    await t.commit();

    res.status(201).json({
      message: "✅ Venta registrada con éxito y stock actualizado.",
      idventa: nuevaVenta.id,
    });
  } catch (error) {
    await t.rollback();
    console.error("❌ Error al registrar venta:", error);
    res.status(500).json({ message: error.message || "Error interno al registrar la venta." });
  }
};
*/
/*
const crearVenta = async (req, res) => {
  const { fecha, usuarioalta, detalles, pagos } = req.body;
  const t = await db.sequelize.transaction();

  try {
    // 🔹 Validaciones básicas
    if (!detalles || detalles.length === 0) {
      return res.status(400).json({ message: "La venta no tiene productos." });
    }

    if (!pagos || pagos.length === 0) {
      return res
        .status(400)
        .json({ message: "Debe ingresar al menos un método de pago." });
    }

    const preciototal = detalles.reduce(
      (acc, item) => acc + item.preciototal,
      0
    );
    const totalPagos = pagos.reduce(
      (acc, p) => acc + Number(p.monto || 0),
      0
    );

    if (Math.abs(totalPagos - preciototal) > 0.1) {
      return res.status(400).json({
        message: "La suma de los pagos no coincide con el total de la venta.",
      });
    }

    // 🔹 Determinar tipo de pago general (ENUM)
    const tipoPago = pagos.length === 1 ? pagos[0].metodo : "mixto";

    // 🔹 Crear cabecera
    const nuevaVenta = await Venta.create(
      {
        fecha,
        metodopago: tipoPago, // efectivo / mercadolibre / mixto
        usuarioalta,
        preciototal,
        fechaalta: new Date(),
        fechaedicion: new Date(),
        usuarioedicion: usuarioalta,
      },
      { transaction: t }
    );

    // 🔹 Insertar detalles
    const detallesConFK = detalles.map((det) => ({
      ...det,
      ventaid: nuevaVenta.id,
    }));

    await VentaDetalle.bulkCreate(detallesConFK, { transaction: t });

    // 🔹 Descontar stock FIFO con lock
    for (const item of detalles) {
      let cantidadRestante = item.cantidad;

      const stockDisponible = await Stock.findAll({
        where: { productoid: item.productoid },
        order: [
          [Sequelize.literal("fechavencimiento IS NULL"), "ASC"],
          ["fechavencimiento", "ASC"],
        ],
        transaction: t,
        lock: t.LOCK.UPDATE,
        skipLocked: true,
      });

      for (const stock of stockDisponible) {
        if (cantidadRestante <= 0) break;

        if (stock.cantidad >= cantidadRestante) {
          stock.cantidad -= cantidadRestante;
          await stock.save({ transaction: t });
          cantidadRestante = 0;
        } else {
          cantidadRestante -= stock.cantidad;
          stock.cantidad = 0;
          await stock.save({ transaction: t });
        }
      }

      if (cantidadRestante > 0) {
        throw new Error(
          `No hay stock suficiente para el producto con ID ${item.productoid}`
        );
      }
    }

    // 🔹 Registrar pagos
    for (const pago of pagos) {
      await VentaPago.create(
        {
          ventaid: nuevaVenta.id,
          metodo: pago.metodo,
          monto: pago.monto,
          usuarioalta,
          fechaalta: new Date(),
        },
        { transaction: t }
      );
    }

    await t.commit();

    res.status(201).json({
      message: "✅ Venta registrada con éxito (pagos múltiples incluidos).",
      idventa: nuevaVenta.id,
    });
  } catch (error) {
    await t.rollback();
    console.error("❌ Error al registrar venta:", error);
    res.status(500).json({
      message: error.message || "Error interno al registrar la venta.",
    });
  }
};

*/
/*
const crearVenta = async (req, res) => {
  const { fecha, usuarioalta, detalles, pagos } = req.body;
  const t = await db.sequelize.transaction();

  try {
    // -------------------------------
    // 🔹 VALIDACIONES BÁSICAS
    // -------------------------------
    if (!detalles || detalles.length === 0) {
      return res.status(400).json({ message: "La venta no tiene productos." });
    }

    if (!pagos || pagos.length === 0) {
      return res.status(400).json({ message: "Debe ingresar al menos un método de pago." });
    }

    const preciototal = detalles.reduce((acc, i) => acc + i.preciototal, 0);
    const totalPagos = pagos.reduce((acc, p) => acc + Number(p.monto || 0), 0);

    if (Math.abs(totalPagos - preciototal) > 0.1) {
      return res.status(400).json({ message: "La suma de los pagos no coincide con el total de la venta." });
    }

    // -------------------------------
    // 🔹 TIPO DE PAGO GENERAL
    // -------------------------------
    const tipoPago = pagos.length === 1 ? pagos[0].metodo : "mixto";

    // -------------------------------
    // 🔹 CREAR CABECERA
    // -------------------------------
    const nuevaVenta = await Venta.create(
      {
        fecha,
        metodopago: tipoPago,
        usuarioalta,
        preciototal,
        fechaalta: new Date(),
        fechaedicion: new Date(),
        usuarioedicion: usuarioalta,
      },
      { transaction: t }
    );

    // -------------------------------
    // 🔹 INSERTAR DETALLES
    // -------------------------------
    const detallesConFK = detalles.map((det) => ({
      ...det,
      ventaid: nuevaVenta.id,
    }));

    await VentaDetalle.bulkCreate(detallesConFK, { transaction: t });

    // -------------------------------
    // 🔥 DESCONTAR STOCK (FIFO) SEGURO
    // 🔥 SIN skipLocked
    // 🔥 CON ELIMINACIÓN DE REGISTROS EN 0
    // 🔥 CONTROL DE STOCK NEGATIVO
      // -------------------------------// -------------------------------
  // 🔥 DESCONTAR STOCK (FIFO) — con excepción para balanza
  // -------------------------------
  for (const item of detalles) {

    // 🟣 1) Obtener info del producto
  const producto = await Producto.findByPk(item.productoid);

  // 🟢 2) SI ES BALANZA → NO SE DESCARGA STOCK
  if (producto?.esBalanza === true || item.esBalanza === true) {
    console.log(`Producto ${producto.descripcion} es de balanza → no descuenta stock.`);
    continue;
  }

  // 🟡 3) Producto normal → aplicar FIFO como siempre
  let cantidadRestante = item.cantidad;

  const stockDisponible = await Stock.findAll({
    where: { productoid: item.productoid },
    order: [
      [Sequelize.literal("fechavencimiento IS NULL"), "ASC"],
      ["fechavencimiento", "ASC"],
    ],
    transaction: t,
    lock: t.LOCK.UPDATE,
  });

  for (const stock of stockDisponible) {
    if (cantidadRestante <= 0) break;

    if (stock.cantidad >= cantidadRestante) {
      stock.cantidad -= cantidadRestante;
      await stock.save({ transaction: t });

      if (stock.cantidad === 0) {
        await stock.destroy({ transaction: t });
      }

      cantidadRestante = 0;
    } else {
      cantidadRestante -= stock.cantidad;
      stock.cantidad = 0;
      await stock.save({ transaction: t });
      await stock.destroy({ transaction: t });
    }
  }

  if (cantidadRestante > 0) {
    throw new Error(`No hay stock suficiente para el producto con ID ${item.productoid}.`);
  }

  // 🔥 Validación final de consistencia
  const totalPostVenta = await Stock.sum("cantidad", {
    where: { productoid: item.productoid },
    transaction: t,
  });

  if (totalPostVenta < 0) {
    throw new Error("Inconsistencia detectada: stock negativo.");
  }
}


    // -------------------------------
    // 💳 REGISTRAR PAGOS
    // -------------------------------
    for (const pago of pagos) {
      await VentaPago.create(
        {
          ventaid: nuevaVenta.id,
          metodo: pago.metodo,
          monto: pago.monto,
          usuarioalta,
          fechaalta: new Date(),
        },
        { transaction: t }
      );
    }

    // -------------------------------
    // 🔥 COMMIT FINAL
    // -------------------------------
    await t.commit();

    return res.status(201).json({
      message: "✅ Venta registrada con éxito.",
      idventa: nuevaVenta.id,
    });
  } catch (error) {
    await t.rollback();
    console.error("❌ Error al registrar venta:", error);

    return res.status(500).json({
      message: error.message || "Error interno al registrar la venta.",
    });
  }
};
*/
const crearVenta = async (req, res) => {
  const { fecha, usuarioalta, detalles, pagos } = req.body;

  // -------------------------------
  // 🔹 VALIDACIONES INICIALES
  // (antes de abrir la transacción: si no, los "return" dejaban la
  // transacción abierta y la conexión ocupada en el pool)
  // -------------------------------
  if (!detalles?.length)
    return res.status(400).json({ message: "La venta no tiene productos." });

  if (!pagos?.length)
    return res.status(400).json({ message: "Debe ingresar al menos un método de pago." });

  const preciototal = detalles.reduce((acc, i) => acc + i.preciototal, 0);
  const totalPagos = pagos.reduce((acc, p) => acc + Number(p.monto || 0), 0);

  if (Math.abs(totalPagos - preciototal) > 0.1) {
    return res.status(400).json({
      message: "La suma de los pagos no coincide con el total de la venta.",
    });
  }

  const t = await db.sequelize.transaction();

  try {
    // -------------------------------
    // 🔹 ¿ES DE BALANZA? → se toma de la base, no del navegador
    // -------------------------------
    const ids = [...new Set(detalles.map((d) => d.productoid))];
    const productos = await Producto.findAll({
      where: { id: ids },
      attributes: ["id", "esBalanza"],
      raw: true,
      transaction: t,
    });
    const esBalanzaPorId = new Map(
      productos.map((p) => [Number(p.id), Boolean(p.esBalanza ?? p.esbalanza)])
    );

    for (const item of detalles) {
      if (!esBalanzaPorId.has(Number(item.productoid))) {
        throw new Error(`Producto inexistente: ${item.descripcion || item.productoid}`);
      }
      item.esbalanza = esBalanzaPorId.get(Number(item.productoid));

      if (!item.esbalanza) {
        item.cantidad = Number(item.cantidad);
        if (!Number.isInteger(item.cantidad) || item.cantidad <= 0) {
          throw new Error(`Cantidad inválida para el producto ${item.descripcion}.`);
        }
      }
    }

    // -------------------------------
    // 🔹 TIPO DE PAGO GENERAL
    // -------------------------------
    const tipoPago = pagos.length === 1 ? pagos[0].metodo : "mixto";

    // -------------------------------
    // 🔹 CREAR CABECERA
    // -------------------------------
    const nuevaVenta = await Venta.create(
      {
        fecha,
        metodopago: tipoPago,
        usuarioalta,
        preciototal,
        fechaalta: new Date(),
        fechaedicion: new Date(),
        usuarioedicion: usuarioalta,
      },
      { transaction: t }
    );

    // -------------------------------
    // 🔹 INSERTAR DETALLES
    // -------------------------------
    await VentaDetalle.bulkCreate(
      detalles.map((d) => ({ ...d, ventaid: nuevaVenta.id })),
      { transaction: t }
    );

    // -------------------------------
    // 🔥 DESCONTAR STOCK FIFO (solo normales)
    // Se recorre ordenado por productoid para que dos ventas simultáneas
    // bloqueen los lotes en el mismo orden y no generen deadlocks.
    // -------------------------------
    const detallesOrdenados = [...detalles].sort(
      (a, b) => Number(a.productoid) - Number(b.productoid)
    );
    for (const item of detallesOrdenados) {
      
      // 👉 FIAMBRE: NO descontar stock (dato validado contra la base arriba)
      if (item.esbalanza) continue;

      let cantidadRestante = item.cantidad;

      // Sin skipLocked: si otra venta tiene bloqueado el lote, se espera a
      // que termine en lugar de saltearlo (saltearlo hacía fallar la venta
      // o descontar de otro lote).
      const stockDisponible = await Stock.findAll({
        where: { productoid: item.productoid },
        order: [
          [Sequelize.literal("fechavencimiento IS NULL"), "ASC"],
          ["fechavencimiento", "ASC"],
        ],
        transaction: t,
        lock: t.LOCK.UPDATE,
      });

      if (stockDisponible.length === 0) {
        throw new Error(
          `No existe stock disponible para el producto ${item.descripcion}`
        );
      }

      for (const lote of stockDisponible) {
        if (cantidadRestante <= 0) break;

        if (lote.cantidad >= cantidadRestante) {
          lote.cantidad -= cantidadRestante;
          await lote.save({ transaction: t });
          cantidadRestante = 0;
        } else {
          cantidadRestante -= lote.cantidad;
          lote.cantidad = 0;
          await lote.save({ transaction: t });
        }
      }

      if (cantidadRestante > 0) {
        throw new Error(
          `No hay stock suficiente para el producto ${item.descripcion}. Recargue la pagina y valida el stock.`
        );
      }

      // 🔒 Validar que no quede stock negativo
      const totalPostVenta = await Stock.sum("cantidad", {
        where: { productoid: item.productoid },
        transaction: t,
      });

      if (totalPostVenta < 0) {
        throw new Error("Inconsistencia detectada: stock negativo.");
      }
    }

    // -------------------------------
    // 💳 REGISTRAR PAGOS
    // -------------------------------
    for (const p of pagos) {
      await VentaPago.create(
        {
          ventaid: nuevaVenta.id,
          metodo: p.metodo,
          monto: p.monto,
          usuarioalta,
          fechaalta: new Date(),
        },
        { transaction: t }
      );
    }

    // -------------------------------
    // 🔥 CONFIRMAMOS TODO
    // -------------------------------
    await t.commit();

    return res.status(201).json({
      message: "Venta registrada con éxito.",
      idventa: nuevaVenta.id,
    });
  } catch (error) {
    await t.rollback();
    console.error("❌ Error al registrar venta:", error);
    return res.status(500).json({
      message: error.message || "Error interno al registrar la venta.",
    });
  }
};




const listarVentas = async (req, res) => {
  const { page = 1, limit = 10, fechaDesde, fechaHasta, producto } = req.query;
  const offset = (parseInt(page) - 1) * parseInt(limit);

  try {
    // Filtro por fecha
    let whereVenta = {};
    if (fechaDesde && fechaHasta) {
      whereVenta.fecha = {
        [Op.between]: [fechaDesde, fechaHasta],
      };
    }

    // Filtro de producto
    let whereProducto = undefined;
    let requiredProducto = false;
    if (producto) {
      whereProducto = {
        [Op.or]: [
          { codigo_producto: { [Op.like]: `%${producto}%` } },
          { descripcion: { [Op.like]: `%${producto}%` } },
        ],
      };
      requiredProducto = true; // 🔥 importante para que filtre
    }

    const { count, rows } = await Venta.findAndCountAll({
      where: whereVenta,
      limit: parseInt(limit),
      offset,
      order: [["fecha", "DESC"]],
      distinct: true, // evita duplicados en count
      include: [
        {
          model: VentaDetalle,
          as: "detalles",
          include: [
            {
              model: Producto,
              as: "producto",
              attributes: ["codigo_producto", "descripcion"],
              where: whereProducto,
              required: requiredProducto, // 🔥 fuerza el INNER JOIN si hay filtro
            },
          ],
        },
        {
          model: VentaPago,
          as: "pagos",
        },
      ],
    });

    return res.json({
      total: count,
      page: parseInt(page),
      perPage: parseInt(limit),
      ventas: rows,
    });
  } catch (error) {
    console.error("❌ Error al listar ventas:", error);
    return res.status(500).json({ message: "Error al listar ventas." });
  }
};
module.exports = {
  crearVenta,
  listarVentas
};
