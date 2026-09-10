
import axios from './axiosConfig';

export const createVenta = async (payload) => {
  const res = await axios.post(`/ventas`, payload);
  return res.data;
};

export const getVentas = async (params = {}) => {
  const res = await axios.get('/ventas', { params });
  return res.data;
};
