// models/ArqueoCaja.js
module.exports = (sequelize, DataTypes) => {
  const ArqueoCaja = sequelize.define('ArqueoCaja', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    usuario: { type: DataTypes.STRING, allowNull: false },
    fecha: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },

    declaradoEfectivo: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    declaradoMercadoPago: { type: DataTypes.DECIMAL(10, 2), allowNull: false },

    calculadoEfectivo: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    calculadoMercadoPago: { type: DataTypes.DECIMAL(10, 2), allowNull: false },

    diferenciaEfectivo: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    diferenciaMercadoPago: { type: DataTypes.DECIMAL(10, 2), allowNull: false },

    observacion: { type: DataTypes.STRING }
  }, {
    tableName: 'arqueoscaja',
    timestamps: false
  });

  return ArqueoCaja;
};
