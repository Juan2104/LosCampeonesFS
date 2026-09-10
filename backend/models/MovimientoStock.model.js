// models/MovimientoStock.js
module.exports = (sequelize, DataTypes) => {
  const MovimientoStock = sequelize.define('MovimientoStock', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    productoid: { type: DataTypes.INTEGER, allowNull: false },
    cantidad: { type: DataTypes.INTEGER, allowNull: false },
    tipo: { type: DataTypes.STRING, allowNull: false }, // 'Ingreso', 'Venta', 'Ajuste'
    referencia: { type: DataTypes.STRING },             // id de venta, ingreso, etc.
    observacion: { type: DataTypes.STRING },
    usuario: { type: DataTypes.STRING },
    fecha: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
  }, {
    tableName: 'movimientosstock',
    timestamps: false
  });

  MovimientoStock.associate = (models) => {
    MovimientoStock.belongsTo(models.Producto, {
      foreignKey: 'productoid',
      as: 'producto'
    });
  };

  return MovimientoStock;
};
