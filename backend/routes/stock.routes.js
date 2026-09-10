const express = require('express');
const router = express.Router();
const { listarStock, listarStockAgrupado, ajustarStock, obtenerStockPorProducto, getProximosAVencer,getVencidos, getHistorialStockPorCodigo } = require('../controllers/stock.controller');
const { verifyToken, isAdmin } = require('../middlewares/auth.middleware');

router.use(verifyToken);

router.get('/', listarStock);
router.get('/agrupado', listarStockAgrupado);
router.post('/ajustar', isAdmin, ajustarStock);
router.get('/porproducto/:id', obtenerStockPorProducto);
router.get("/proximos-vencer", getProximosAVencer);
router.get("/vencidos", getVencidos);
router.get(
  '/historial/:codigo_producto',
  getHistorialStockPorCodigo
);

module.exports = router;
