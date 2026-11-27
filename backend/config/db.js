const { Sequelize } = require('sequelize');
require('dotenv').config();

const sequelize = new Sequelize(
  process.env.DB_NAME,
  process.env.DB_USER,
  process.env.DB_PASSWORD,
  {
    host: process.env.DB_HOST,
    port: process.env.DB_PORT || 3306,
    dialect: 'mysql',

    // 🔹 Pool de conexiones optimizado
    pool: {
      max: 20,        // conexiones simultáneas máximas
      min: 5,         // mínimas abiertas
      acquire: 30000, // espera máxima antes de lanzar timeout (30 s)
      idle: 10000     // cierra conexiones ociosas después de 10 s
    },

    // 🔹 Timeout de conexión a MySQL (evita cuelgues en redes lentas)
    dialectOptions: {
      connectTimeout: 60000 // 60 s
    },

    // 🔹 Opcional: desactivar logs en producción
    logging: false
  }
);

module.exports = sequelize;
