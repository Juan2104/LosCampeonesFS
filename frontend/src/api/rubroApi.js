import API from './axiosConfig';

export const getRubros = async () => {
  const res = await API.get('/rubros');
  return res.data;
};
