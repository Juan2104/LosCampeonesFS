// routes/arqueo.routes.js
const express = require('express');
const router = express.Router();
const { registrarArqueo, listarArqueos } = require('../controllers/arqueo.controller');

router.post('/', registrarArqueo);
router.get('/', listarArqueos);

module.exports = router;
