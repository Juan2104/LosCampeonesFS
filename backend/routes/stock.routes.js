const express = require('express');
const router = express.Router();
const { listarStock, listarStockAgrupado, ajustarStock, obtenerStockPorProducto, getProximosAVencer,getVencidos, getHistorialStockPorCodigo } = require('../controllers/stock.controller');

router.get('/', listarStock);
router.get('/agrupado', listarStockAgrupado);
router.post('/ajustar', ajustarStock);
router.get('/porproducto/:id', obtenerStockPorProducto);
router.get("/proximos-vencer", getProximosAVencer);
router.get("/vencidos", getVencidos);
router.get(
  '/historial/:codigo_producto',
  getHistorialStockPorCodigo
);

module.exports = router;
