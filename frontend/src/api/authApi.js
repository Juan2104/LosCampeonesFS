import API from './axiosConfig';

export const login = async (username, password) => {
  try {
    const res = await API.post('/auth/login', { username, password });
    return res.data;
  } catch (error) {
    throw error.response?.data || { error: 'Error inesperado' };
  }
};
