// routes/arqueo.routes.js
const express = require('express');
const router = express.Router();
const { registrarArqueo, listarArqueos } = require('../controllers/arqueo.controller');
const { verifyToken, isAdmin } = require('../middlewares/auth.middleware');

router.post('/', verifyToken, registrarArqueo);
router.get('/', verifyToken, isAdmin, listarArqueos);

module.exports = router;
