const express = require('express');
const router = express.Router();
const {
  crearIngresoConDetalles,
  obtenerIngresoConDetalles,
  listarIngresos
} = require('../controllers/stockIngreso.controller');

router.post('/', crearIngresoConDetalles);
router.get('/', listarIngresos);
router.get('/:id', obtenerIngresoConDetalles);

module.exports = router;