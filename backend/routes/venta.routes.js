const express = require('express');
const router = express.Router();
const ventaController = require('../controllers/venta.controller');
const { verifyToken } = require('../middlewares/auth.middleware');

router.post('/', verifyToken, ventaController.crearVenta);
router.get('/', verifyToken, ventaController.listarVentas);
module.exports = router;
