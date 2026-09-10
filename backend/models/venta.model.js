module.exports = (sequelize, DataTypes) => {
  const Venta = sequelize.define('Venta', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    fecha: {
      type: DataTypes.DATEONLY,
      defaultValue: DataTypes.NOW
    },
    metodopago: {
      type: DataTypes.ENUM('efectivo', 'mercadolibre', 'mixto'),
      allowNull: false
    },
    preciototal: {
      type: DataTypes.INTEGER,
      defaultValue: 0
    },
    fechaalta: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW
    },
    fechaedicion: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW
    },
    usuarioalta: {
      type: DataTypes.STRING
    },
    usuarioedicion: {
      type: DataTypes.STRING
    }
  }, {
    tableName: 'ventas',
    timestamps: false
  });

  Venta.associate = (models) => {
    Venta.hasMany(models.VentaDetalle, {
      foreignKey: 'ventaid',
      as: 'detalles'
    });
    
  Venta.hasMany(models.VentaPago, {
    foreignKey: 'ventaid',
    as: 'pagos'
  });
  };

  return Venta;
};
