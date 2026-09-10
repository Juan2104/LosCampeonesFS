const express = require('express');
const router = express.Router();
const { getRubros, createRubro } = require('../controllers/rubro.controller');

router.get('/', getRubros);
router.post('/', createRubro);

module.exports = router;
