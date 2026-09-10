module.exports = (sequelize, DataTypes) => {
  const Stock = sequelize.define('Stock', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    productoid: { type: DataTypes.INTEGER, allowNull: false },
    codigo: { type: DataTypes.STRING, allowNull: false },
    descripcion: { type: DataTypes.STRING, allowNull: false },
    cantidad: { type: DataTypes.INTEGER, allowNull: false },
    fechavencimiento: { type: DataTypes.DATEONLY, allowNull: true },
    fechaalta: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    fechaedicion: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    usuarioalta: { type: DataTypes.STRING },
    usuarioedicion: { type: DataTypes.STRING }
  }, {
    tableName: 'stock',
    timestamps: false
  });

  Stock.associate = (models) => {
    Stock.belongsTo(models.Producto, {
      foreignKey: 'productoid',
      as: 'producto'
    });
  };

  return Stock;
};
