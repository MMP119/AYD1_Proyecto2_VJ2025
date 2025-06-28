import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Sidebar() {
  const { user, logout } = useAuth();
  const location = useLocation();

  let links = [];
  if (user?.role === "admin") {
    links = [
        { path: "/admin/dashboard", label: "Dashboard" },
        { path: "/admin/companies/pending", label: "Empresas Pendientes" },
        { path: "/admin/companies/approved", label: "Empresas Aprobadas" },
        { path: "/admin/user-management", label: "Gestión de Usuarios" },
        { path: "/admin/reports", label: "Reportes" },
        // { path: "/admin/editprofilecompany", label: "Editar Perfil de Empresa" },
        // { path: "/admin/viewprofilecompany", label: "Perfil Empresa" },
        { path: "/admin/downloaderport", label: "Descargar Reportes" },
        { path: "/admin/reportusercompany", label: "Reporte Usuario Empresa" },
        { path: "/admin/reportcompanyuser", label: "Reporte Empresa Usuario" },
      ]
  }else if (user?.role === "user"){  
    links = [
        { path: "/user/dashboard", label: "Dashboard" },
        { path: "/user/job-offers", label: "Ofertas de trabajo" },
        { path: "/user/companies", label: "Empresas" },
        { path: "/user/job-applications", label: "Mis Postulaciones" },
        { path: "/user/profile", label: "Perfil" },
    ] 
  }else if (user?.role === "company") {
    links = [
        {path: "/company/dashboard", label: "Dashboard" },
        {path: "/company/applicationsmanagment", label: "Gestion de aplicaciones" },
        {path: "/company/attendapplication", label: "Atender Aplicacion" },
        {path: "/company/joboffers", label: "Crear Ofertas de Trabajo" },
        {path: "/company/jobhistory", label: "Historial Ofertas de Trabajo" },
        {path: "/company/profile", label: "Perfil" },
        {path: "/company/managejobs", label: "Modificar Ofertas" },
        //acá sigue añadiendo más rutas y labels que son los que se muestran en la barra lateral
    ] 
  }

  return (
    <aside className="bg-gray-800 text-white w-64 min-h-screen p-6 fixed">
      <h2 className="text-xl font-bold mb-6">
        {"TechTrabajo"}
      </h2>

      <nav className="space-y-4">
        {links.map(({ path, label }) => (
          <Link
            key={path}
            to={path}
            className={`block px-3 py-2 rounded ${
              location.pathname === path
                ? "bg-gray-700"
                : "hover:bg-gray-700 transition"
            }`}
          >
            {label}
          </Link>
        ))}
      </nav>
    </aside>
  );
}
