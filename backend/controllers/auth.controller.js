const { User, Role } = require('../models');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
require('dotenv').config();

exports.register = async (req, res) => {
  const { username, password, roleName } = req.body;

  try {
    const role = await Role.findOne({ where: { name: roleName || 'user' } });
    if (!role) return res.status(400).json({ error: 'Rol no válido' });

    const hashed = await bcrypt.hash(password, 10);
    const user = await User.create({ username, password: hashed, roleId: role.id });

    res.json({ message: 'Usuario creado', user: { id: user.id, username: user.username, role: role.name } });
  } catch (error) {
    res.status(500).json({ error: 'Error al registrar usuario' });
  }
};

exports.login = async (req, res) => {
  const { username, password } = req.body;

  try {
    const user = await User.findOne({ where: { username }, include: ['role'] });
    if (!user) return res.status(401).json({ error: 'Usuario no encontrado' });

    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(401).json({ error: 'Contraseña incorrecta' });

    const token = jwt.sign({
      id: user.id,
      username: user.username,
      role: user.role.name
    }, process.env.JWT_SECRET, { expiresIn: '365d' });

        res.json({
      username: user.username,
      rol: user.role.name,
      token
    });
  } catch (error) {
    res.status(500).json({ error: 'Error en el login' });
  }
};
