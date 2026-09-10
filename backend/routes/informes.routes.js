// routes/informes.routes.js
const express = require('express');
const router = express.Router();
const { obtenerResumen } = require('../controllers/informes.controller');

router.get('/resumen', obtenerResumen);

module.exports = router;
