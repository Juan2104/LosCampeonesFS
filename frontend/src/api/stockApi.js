// stockApi.js
import axios from './axiosConfig';

export const postIngresoStock = async (payload) => {
  const res = await axios.post(`/ingresos`, payload);
  return res.data;
};

export const getIngresos = async (params) => {
  const res = await axios.get("/ingresos", {
    params, // 🔥 ESTO ES LA CLAVE
  });
  return res.data;
};


export const getIngresoDetalle = async (id) => {
  const res = await axios.get(`/ingresos/${id}`);
  return res.data;
};

export const getStock = async () => {
  const res = await axios.get('/stock/agrupado', {
    params: {
      limit: 1000 // o más si querés traer todo
    }
  });
  return res.data;
};

export const listarStock = async (params = {}) => {
  const res = await axios.get('/stock', { params });
  return res.data;
};


export const ajustarStock = async (data) => {
  const res = await axios.post('/stock/ajustar', data);
  return res.data;
};

export const obtenerStockPorProducto = async (productoid) => {
  const res = await axios.get(`/stock/porproducto/${productoid}`);
  return res.data;
};

export const listarProximosVencer = async () => {
  const res = await axios.get("/stock/proximos-vencer");
  return res.data;
};


export const listarVencidos = async () => {
  const res = await axios.get("/stock/vencidos");
  return res.data;
};


export const getHistorialStockPorCodigo = async (productoid) => {
  const res = await axios.get(`/stock/historial/${productoid}`);
  return res.data;
};