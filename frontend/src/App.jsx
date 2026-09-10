import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Login from "./pages/Login";
import AdminDashboard from "./pages/Dashboard/AdminDashboard";
import UserDashboard from "./pages/Dashboard/UserDashboard";
import AltaProducto from "./pages/Productos/AltaProducto";
import PrivateRoute from "./routes/PrivateRoute";
import DashboardLayout from "./pages/Dashboard/DashboardLayout";
import IngresoStock from './pages/Stock/IngresoStock';
import ConsultaIngresos from './pages/Stock/ConsultaIngresos';
import Ventas from './pages/Ventas/Ventas'
import ListadoVentas from "./pages/Ventas/ListadoVentas";
import ConsultaStock from "./pages/Stock/ConsultaStock";
import AjusteStock from "./pages/Stock/AjusteStock";
import PanelInformes from "./pages/Informes/PanelInformes";
import RegistrarArqueo from "./pages/ArqueoCaja/RegistrarArqueo";
import ListadoArqueos from "./pages/ArqueoCaja/ListadoArqueo";
import HistorialStock from "./pages/Stock/HIstorialStock";

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Login />} />

        {/* Rutas protegidas para ADMIN */}
        <Route element={<PrivateRoute allowedRoles={["admin"]} />}>
          <Route element={<DashboardLayout />}>
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/admin/productos" element={<AltaProducto />} />
            <Route path="/admin/ingresos" element={<ConsultaIngresos />} />
            <Route path="/admin/ingreso" element={<IngresoStock />} />
            <Route path="/admin/consultastock" element={<ConsultaStock />} />
            <Route path="/admin/ventas" element={<Ventas />} />
            <Route path="/admin/listadoventas" element={<ListadoVentas />} />
            <Route path="/admin/ajustes" element={<AjusteStock />} />
            <Route path="/admin/informes" element={<PanelInformes />} />
            <Route path="/admin/arqueo" element={<RegistrarArqueo />} />
            <Route path="/admin/listadoarqueo" element={<ListadoArqueos />} />
            <Route path="/admin/historialstock" element={<HistorialStock />} />

          </Route>
        </Route>

        {/* Rutas protegidas para USER */}
        <Route element={<PrivateRoute allowedRoles={["user"]} />}>
          <Route element={<DashboardLayout />}>
            <Route path="/usuario" element={<UserDashboard />} />
            <Route path="/usuario/ventas" element={<Ventas />} />
            <Route path="/usuario/consultastock" element={<ConsultaStock />} />
            <Route path="/usuario/arqueo" element={<RegistrarArqueo />} />
            <Route path="/usuario/historialstock" element={<HistorialStock />} />

          </Route>
        </Route>

        {/* Fallback */}
        <Route path="*" element={<h1>404 - Página no encontrada</h1>} />
      </Routes>
    </Router>
  );
}

export default App;
