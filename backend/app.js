const express = require('express');
const app = express();
const cors = require('cors');
const { sequelize, Role } = require('./models');
const authRoutes = require('./routes/auth.routes');
require('dotenv').config();
app.use(cors());
app.use(express.json());
app.use('/api/auth', authRoutes);



const PORT = process.env.PORT || 3000;



const productoRoutes = require('./routes/producto.routes');
const rubroRoutes = require('./routes/rubro.routes');
const ingresoRoutes = require('./routes/stockIngreso.routes');
const stockRoutes = require('./routes/stock.routes');
const VentaRoutes = require('./routes/venta.routes');
const informesRoutes = require('./routes/informes.routes');
const arqueoRoutes = require('./routes/arqueo.routes');
app.use('/api/arqueos', arqueoRoutes);
app.use('/api/informes', informesRoutes);
app.use('/api/stock', stockRoutes);
app.use('/api/ingresos', ingresoRoutes);
app.use('/api/productos', productoRoutes);
app.use('/api/rubros', rubroRoutes);
app.use('/api/ventas', VentaRoutes);

  app.listen(PORT, () => console.log(`Backend los campeones corriendo en puerto ${PORT}`));

