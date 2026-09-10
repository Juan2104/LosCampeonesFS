module.exports = (sequelize, DataTypes) => {
  const Rubro = sequelize.define('Rubro', {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    descripcion: { type: DataTypes.STRING, allowNull: false }
  }, {
    tableName: 'rubros',
    timestamps: false
  });

  return Rubro;
};
