const express = require('express');
const router = express.Router();
const { getRubros, createRubro } = require('../controllers/rubro.controller');
const { verifyToken, isAdmin } = require('../middlewares/auth.middleware');

router.use(verifyToken, isAdmin);

router.get('/', getRubros);
router.post('/', createRubro);

module.exports = router;
