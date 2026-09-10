const db = require('../models');
const Rubro = db.Rubro;

const getRubros = async (req, res) => {
  try {
    const rubros = await Rubro.findAll();
    res.json(rubros);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const createRubro = async (req, res) => {
  try {
    const { descripcion } = req.body;
    const nuevoRubro = await Rubro.create({ descripcion });
    res.status(201).json(nuevoRubro);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

module.exports = { getRubros, createRubro };
