import { useState } from "react";
import DashboardLayout from "../../components/DashboardLayout";
import { useAuth } from "../../context/AuthContext";
import url_fetch from '../../enviroment';
import { FaDownload, FaFileAlt, FaChartBar, FaMoneyBillWave } from "react-icons/fa"; // Importando los iconos

export default function ReportsDownload() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const downloadReport = async (endpoint, filename) => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`${url_fetch}${endpoint}`, {
        method: "GET",
        headers: {
          "Authorization": `Bearer ${user?.token}`, // Si necesitas autorización
        },
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || "Error al descargar el reporte");
      }
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout>
      <h1 className="text-2xl font-bold mb-4">Descargar Reportes</h1>
      
      {error && <p className="text-red-600 mb-4">{error}</p>}
      
      <div className="space-y-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Botón Reporte Empresas con más trabajos */}
        <button
          onClick={() => downloadReport("/report/companies-with-most-jobs", "companies_with_most_jobs.pdf")}
          disabled={loading}
          className="flex items-center justify-between p-4 bg-blue-500 text-white rounded-lg shadow-lg hover:bg-blue-600 transition duration-200 ease-in-out transform hover:scale-105 disabled:opacity-50"
        >
          <div className="flex items-center">
            <FaFileAlt className="mr-2 text-xl" />
            <span>Empresas con mas solicitudes de empleo</span>
          </div>
          <FaDownload />
        </button>

        {/* Botón Reporte Categoría de Empleo más Buscada */}
        <button
          onClick={() => downloadReport("/report/most-searched-job-category", "most_searched_job_category.pdf")}
          disabled={loading}
          className="flex items-center justify-between p-4 bg-green-500 text-white rounded-lg shadow-lg hover:bg-green-600 transition duration-200 ease-in-out transform hover:scale-105 disabled:opacity-50"
        >
          <div className="flex items-center">
            <FaChartBar className="mr-2 text-xl" />
            <span>Empleos y categorias mas buscadas</span>
          </div>
          <FaDownload />
        </button>

        {/* Botón Reporte Personalizado */}
        <button
          onClick={() => downloadReport("/report/custom-report", "custom_report.pdf")}
          disabled={loading}
          className="flex items-center justify-between p-4 bg-purple-600 text-white rounded-lg shadow-lg hover:bg-purple-700 transition duration-200 ease-in-out transform hover:scale-105 disabled:opacity-50"
        >
          <div className="flex items-center">
            <FaMoneyBillWave className="mr-2 text-xl" />
            <span>Total usuarios registrados</span>
          </div>
          <FaDownload />
        </button>
      </div>
    </DashboardLayout>
  );
}
