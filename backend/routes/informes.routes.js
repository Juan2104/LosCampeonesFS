// routes/informes.routes.js
const express = require('express');
const router = express.Router();
const { obtenerResumen } = require('../controllers/informes.controller');
const { verifyToken, isAdmin } = require('../middlewares/auth.middleware');

router.get('/resumen', verifyToken, isAdmin, obtenerResumen);

module.exports = router;
