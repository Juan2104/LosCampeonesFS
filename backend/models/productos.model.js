module.exports = (sequelize, DataTypes) => {
  const Producto = sequelize.define(
    "Producto",
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      codigo_producto: { type: DataTypes.STRING, allowNull: false },
      descripcion: { type: DataTypes.STRING, allowNull: false },
      precio: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
      idrubro: { type: DataTypes.INTEGER, allowNull: false },
      fecha_alta: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
      fecha_edicion: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
      usuario_alta: { type: DataTypes.STRING },
      usuario_edicion: { type: DataTypes.STRING },
      esBalanza: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
    },
    {
      tableName: "productos",
      timestamps: false,
    }
  );

  Producto.associate = (models) => {
    Producto.belongsTo(models.Rubro, { foreignKey: "idrubro", as: "rubro" });
  };

  return Producto;
};
