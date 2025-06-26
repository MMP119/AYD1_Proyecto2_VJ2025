import { useState, useEffect } from "react";
import DashboardLayout from "../../components/DashboardLayout";
import { useAuth } from "../../context/AuthContext";
import url_fetch from "../../enviroment";

export default function CompanyReportsList() {
  const { user } = useAuth();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) return;
    fetch(`${url_fetch}/reports/companies`)
      .then((res) => {
        if (!res.ok) throw new Error("Error al cargar reportes de empresas");
        return res.json();
      })
      .then((data) => setReports(data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [user]);

  const processReport = async (reportId, action) => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(
        `${url_fetch}/reports/companies/${reportId}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action }),
        }
      );
      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.detail || "Error al procesar reporte");
      }
      const updated = await response.json();
      setReports((prev) =>
        prev.map((r) =>
          r.ReportId === reportId ? { ...r, Status: updated.Status } : r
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
        <p className="text-gray-600">Cargando reportes de empresas...</p>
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
      <h1 className="text-2xl font-bold mb-4">Reportes de Empresas</h1>
      {reports.length === 0 ? (
        <p className="text-gray-600">No hay reportes para mostrar.</p>
      ) : (
        <table className="min-w-full bg-white border border-gray-200 rounded-lg shadow">
          <thead className="bg-gray-100">
            <tr>
              <th className="py-2 px-4">Usuario</th>
              <th className="py-2 px-4">Empresa</th>
              <th className="py-2 px-4">Categoría</th>
              <th className="py-2 px-4">Motivo</th>
              <th className="py-2 px-4">Fecha</th>
              <th className="py-2 px-4">Estado</th>
              <th className="py-2 px-4">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {reports.map((r) => (
              <tr key={r.ReportId} className="border-t">
                <td className="py-2 px-4">{r.UserName}</td>
                <td className="py-2 px-4">{r.CompanyName}</td>
                <td className="py-2 px-4">{r.Category}</td>
                <td className="py-2 px-4">{r.Reason}</td>
                <td className="py-2 px-4">
                  {new Date(r.ReportDate).toLocaleDateString()}
                </td>
                <td className="py-2 px-4">
                  <span
                    className={`px-2 py-1 rounded-full text-sm ${
                      r.Status === "pending"
                        ? "bg-yellow-200 text-yellow-800"
                        : r.Status === "resolved"
                        ? "bg-green-200 text-green-800"
                        : "bg-red-200 text-red-800"
                    }`}
                  >
                    {r.Status}
                  </span>
                </td>
                <td className="py-2 px-4 space-x-2">
                  <button
                    onClick={() => processReport(r.ReportId, "reject")}
                    className="px-3 py-1 bg-red-500 text-white rounded hover:bg-red-600 disabled:opacity-50"
                  >
                    Rechazar
                  </button>
                  <button
                    onClick={() => processReport(r.ReportId, "resolve")}
                    className="px-3 py-1 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:opacity-50"
                  >
                    Resolver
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
