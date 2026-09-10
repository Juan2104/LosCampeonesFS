module.exports = (sequelize, DataTypes) => {
  const VentaPago = sequelize.define(
    "VentaPago",
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      ventaid: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
          model: "ventas",
          key: "id",
        },
        onDelete: "CASCADE",
      },
      metodo: {
        type: DataTypes.ENUM("efectivo", "mercadolibre"),
        allowNull: false,
      },
      monto: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
        defaultValue: 0,
      },
      fechaalta: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW,
      },
      usuarioalta: {
        type: DataTypes.STRING,
      },
    },
    {
      tableName: "ventapagos",
      timestamps: false,
    }
  );

  VentaPago.associate = (models) => {
    VentaPago.belongsTo(models.Venta, {
      foreignKey: "ventaid",
      as: "venta",
    });
  };

  return VentaPago;
};
