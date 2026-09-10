import axios from 'axios';

const baseURL = import.meta.env.VITE_API_BASE_URL || 'https://loscampeonesmk.com.ar/api/api';

const API = axios.create({
  baseURL,
});

API.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

API.interceptors.response.use(
  (response) => response,
  (error) => {
    const esLogin = error.config?.url?.includes('/auth/login');

    // 401 en /auth/login es "usuario o contraseña incorrectos", no una
    // sesión vencida: ahí no hay que forzar el redirect, se maneja como
    // error normal del formulario de login.
    if (error.response?.status === 401 && !esLogin) {
      localStorage.clear();
      window.location.href = '/';
    }
    return Promise.reject(error);
  }
);

export default API;
