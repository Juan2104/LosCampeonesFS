module.exports = (sequelize, DataTypes) => {
  const StockIngresoDetalle = sequelize.define(
    "StockIngresoDetalle",
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      ingresoid: { type: DataTypes.INTEGER, allowNull: false },
      idlinea: { type: DataTypes.INTEGER, allowNull: false },
      productoid: { type: DataTypes.INTEGER, allowNull: false },
      descripcion: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      cantidad: { type: DataTypes.INTEGER, allowNull: false },
      costounitario: { type: DataTypes.INTEGER, allowNull: true,defaultValue:0  },
      fechavencimiento: { type: DataTypes.DATEONLY, allowNull: true },
      fechaalta: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
      fechaedicion: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
      usuarioalta: { type: DataTypes.STRING },
      usuarioedicion: { type: DataTypes.STRING },
    },
    {
      tableName: "stockingresodetalles",
      timestamps: false,
    }
  );

  StockIngresoDetalle.associate = (models) => {
    StockIngresoDetalle.belongsTo(models.StockIngreso, {
      foreignKey: "ingresoid",
      as: "ingreso",
    });

    StockIngresoDetalle.belongsTo(models.Producto, {
      foreignKey: "productoid",
      as: "producto",
    });
  };

  return StockIngresoDetalle;
};
