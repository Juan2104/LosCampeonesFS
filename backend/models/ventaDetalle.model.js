module.exports = (sequelize, DataTypes) => {
  const VentaDetalle = sequelize.define('VentaDetalle', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    ventaid: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    productoid: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    cantidad: {
      type: DataTypes.INTEGER,
      defaultValue: 1
    },
    preciounitario: {
      type: DataTypes.FLOAT,
      allowNull: false
    },
    preciototal: {
      type: DataTypes.FLOAT,
      allowNull: false
    }
  }, {
    tableName: 'ventadetalles',
    timestamps: false
  });

  VentaDetalle.associate = (models) => {
    VentaDetalle.belongsTo(models.Venta, {
      foreignKey: 'ventaid',
      as: 'venta'
    });

    VentaDetalle.belongsTo(models.Producto, {
      foreignKey: 'productoid',
      as: 'producto'
    });
  };

  return VentaDetalle;
};
