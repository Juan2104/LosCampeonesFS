const express = require('express');
const router = express.Router();
const productoController = require('../controllers/producto.controller');
const { verifyToken, isAdmin } = require('../middlewares/auth.middleware');

router.use(verifyToken, isAdmin);

// 👇 agregá esta línea antes de router.get('/') si querés evitar conflicto
router.get('/:codigo', productoController.getProductoPorCodigo);

router.get('/', productoController.getProductos);
router.post('/', productoController.createProducto);
router.put('/:id', productoController.updateProducto);
router.delete('/:id', productoController.deleteProducto);
router.get("/productos-con-stock", productoController.getProductosConStock);


module.exports = router;
