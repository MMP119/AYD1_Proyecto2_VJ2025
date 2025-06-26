import { useState, useEffect } from "react";
import DashboardLayout from "../../components/DashboardLayout";
import { useAuth } from "../../context/AuthContext";
import url_fetch from '../../enviroment';

export default function UserReportsList() {
  const { user } = useAuth();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Cargar los reportes de usuarios
  useEffect(() => {
    if (!user) return;

    fetch(`${url_fetch}/reports/users`)
      .then((res) => {
        if (!res.ok) throw new Error("Error al cargar los reportes de usuarios");
        return res.json();
      })
      .then((data) => {
        setReports(data);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [user]);

  const processReport = async (reportId, action) => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`${url_fetch}/reports/users/${reportId}/decision`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ valid: action === "ban" }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || "Error al procesar el reporte");
      }

      const result = await response.json();

      // Actualizar el estado del reporte en la interfaz
      setReports((prevReports) =>
        prevReports.map((report) =>
          report.ReportId === reportId
            ? { ...report, Status: result.Status, message: result.message }
            : report
        )
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <p className="text-gray-600">Cargando reportes...</p>
      </DashboardLayout>
    );
  }

  if (error) {
    return (
      <DashboardLayout>
        <p className="text-red-600">{error}</p>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <h1 className="text-2xl font-bold mb-4">Reportes de Usuarios</h1>
      
      {reports.length === 0 ? (
        <p className="text-gray-600">No hay reportes para mostrar.</p>
      ) : (
        <table className="min-w-full bg-white border border-gray-200 rounded-lg shadow-md">
          <thead>
            <tr className="text-left bg-gray-100">
              <th className="py-2 px-4">Empresa</th>
              <th className="py-2 px-4">Categoría</th>
              <th className="py-2 px-4">Motivo</th>
              <th className="py-2 px-4">Fecha de Reporte</th>
              <th className="py-2 px-4">Estado</th>
              <th className="py-2 px-4">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {reports.map((report) => (
              <tr key={report.ReportId} className="border-t">
                <td className="py-2 px-4">{report.CompanyName}</td>
                <td className="py-2 px-4">{report.Category}</td>
                <td className="py-2 px-4">{report.Reason}</td>
                <td className="py-2 px-4">{new Date(report.ReportDate).toLocaleDateString()}</td>
                <td className="py-2 px-4">
                  <span
                    className={`px-3 py-1 rounded-full text-sm ${
                      report.Status === "pending"
                        ? "bg-yellow-200 text-yellow-800"
                        : report.Status === "resolved"
                        ? "bg-green-200 text-green-800"
                        : "bg-red-200 text-red-800"
                    }`}
                  >
                    {report.Status}
                  </span>
                </td>
                <td className="py-2 px-4 flex space-x-2">
                  <button
                    onClick={() => processReport(report.ReportId, "reject")}
                    disabled={loading}
                    className="px-3 py-1 bg-red-500 text-white rounded hover:bg-red-600 disabled:opacity-50 transition"
                  >
                    Rechazar
                  </button>
                  <button
                    onClick={() => processReport(report.ReportId, "ban")}
                    disabled={loading}
                    className="px-3 py-1 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:opacity-50 transition"
                  >
                    Dar de baja
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </DashboardLayout>
  );
}
