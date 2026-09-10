import { Navigate, Outlet } from 'react-router-dom';

const PrivateRoute = ({ allowedRoles }) => {
  const token = localStorage.getItem('token');
  const rol = localStorage.getItem('rol');
  const usuario = localStorage.getItem('usuario');

  if (!token) return <Navigate to="/" />;

  return allowedRoles.includes(rol) ? <Outlet /> : <Navigate to="/" />;
};

export default PrivateRoute;
