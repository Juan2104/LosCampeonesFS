import API from './axiosConfig';

export const getProductos = async (params = {}) => {
  const res = await API.get('/productos', { params });
  return res.data;
};

export const createProducto = async (data) => {
  const res = await API.post('/productos', data);
  return res.data;
};

export const updateProducto = async (id, data) => {
  const res = await API.put(`/productos/${id}`, data);
  return res.data;
};

export const deleteProducto = async (id) => {
  const res = await API.delete(`/productos/${id}`);
  return res.data;
};

export const getProductoPorCodigo = async (codigo) => {
  const res = await API.get(`/productos/${codigo}`);
  return res.data;
};