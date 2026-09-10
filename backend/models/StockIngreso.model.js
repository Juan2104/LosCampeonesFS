module.exports = (sequelize, DataTypes) => {
  const StockIngreso = sequelize.define('StockIngreso', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    fecha: {
      type: DataTypes.DATEONLY,
      defaultValue: DataTypes.NOW
    },
    nrocomprobante: {
      type: DataTypes.STRING,
      allowNull: false
    },
    nroordenproveedor: {
      type: DataTypes.STRING
    },
    proveedornombre: {
      type: DataTypes.STRING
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
    tableName: 'stockingresos',
    timestamps: false
  });

  StockIngreso.associate = (models) => {
    StockIngreso.hasMany(models.StockIngresoDetalle, {
      foreignKey: 'ingresoid',
      as: 'detalles'
    });
  };

  return StockIngreso;
};
