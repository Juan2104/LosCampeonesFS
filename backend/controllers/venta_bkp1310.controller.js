const { Sequelize, Op } = require("sequelize");
const db = require("../models");
const Venta = db.Venta;
const VentaDetalle = db.VentaDetalle;
const Stock = db.Stock;
const Producto = db.Producto;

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

    // 🔁 Descontar stock físico por producto, priorizando por vencimiento (FIFO)
    for (const item of detalles) {
      let cantidadRestante = item.cantidad;

      // Buscar lotes de stock del producto ordenados por fecha de vencimiento
      const stockDisponible = await Stock.findAll({
        where: { productoid: item.productoid },
        order: [
          [Sequelize.literal("fechavencimiento IS NULL"), "ASC"], // primero los que NO son null
          ["fechavencimiento", "ASC"], // luego por fecha
        ],
        transaction: t,
      });

      for (const stock of stockDisponible) {
        if (cantidadRestante <= 0) break;

        if (stock.cantidad >= cantidadRestante) {
          // Se puede descontar todo desde este lote
          stock.cantidad -= cantidadRestante;
          await stock.save({ transaction: t });
          cantidadRestante = 0;
        } else {
          // Agotar este lote y seguir con el siguiente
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
      message: "Venta registrada con éxito y stock actualizado.",
      idventa: nuevaVenta.id,
    });
  } catch (error) {
    await t.rollback();
    console.error("❌ Error al registrar venta:", error);
    res.status(500).json({ message: "Error interno al registrar la venta." });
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
