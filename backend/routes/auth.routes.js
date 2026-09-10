const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const { verifyToken, isAdmin } = require('../middlewares/auth.middleware');

router.post('/register', verifyToken, isAdmin, authController.register);
router.post('/login', authController.login);

// Ruta de prueba protegida
router.get('/admin-only', verifyToken, isAdmin, (req, res) => {
  res.json({ message: `Hola Admin ${req.user.username}` });
});

module.exports = router;
