import { useEffect, useState } from "react";
import DashboardLayout from "../../components/DashboardLayout";
import url_fetch from '../../enviroment';

export default function ApprovedCompanies() {
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);
  const [error, setError] = useState("");

  // Cargar empresas aprobadas
  useEffect(() => {
    async function fetchApproved() {
      try {
        const res = await fetch(`${url_fetch}/companies/approved`);
        const data = await res.json();
        setCompanies(data);
      } catch (e) {
        setError("No se pudieron cargar las empresas aprobadas.");
      } finally {
        setLoading(false);
      }
    }
    fetchApproved();
  }, []);

  // Dar de baja empresa usando DELETE
  const handleDeactivate = async (companyId) => {
    setError("");
    if (!confirm("¿Seguro que deseas desactivar esta empresa?")) return;
    setProcessingId(companyId);
    try {
      const res = await fetch(
        `${url_fetch}/companies/${companyId}`,
        { method: "DELETE" }
      );
      if (res.ok) {
        setCompanies(prev => prev.filter(c => c.CompanyId !== companyId));
      } else {
        const data = await res.json();
        setError(data.message || "Error al desactivar la empresa.");
      }
    } catch {
      setError("Error de red. Intenta nuevamente.");
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <DashboardLayout>
      <h1 className="text-2xl font-bold mb-4">Empresas Aprobadas</h1>

      {loading ? (
        <p>Cargando empresas aprobadas...</p>
      ) : error ? (
        <p className="text-red-600 mb-4">{error}</p>
      ) : companies.length === 0 ? (
        <p>No hay empresas activas en la plataforma.</p>
      ) : (
        <table className="w-full text-left border">
          <thead className="bg-gray-200">
            <tr>
              <th className="p-2">Nombre</th>
              <th className="p-2">NIT</th>
              <th className="p-2">Dirección</th>
              <th className="p-2">Teléfono</th>
              <th className="p-2">Giro</th>
              <th className="p-2">Correo</th>
              <th className="p-2">Acción</th>
            </tr>
          </thead>
          <tbody>
            {companies.map(company => (
              <tr key={company.CompanyId} className="border-t">
                <td className="p-2">{company.CompanyName}</td>
                <td className="p-2">{company.NIT}</td>
                <td className="p-2">{company.Address}</td>
                <td className="p-2">{company.Phone}</td>
                <td className="p-2">{company.LineOfBusiness}</td>
                <td className="p-2">{company.Email}</td>
                <td className="p-2">
                  <button
                    onClick={() => handleDeactivate(company.CompanyId)}
                    disabled={processingId === company.CompanyId}
                    className="px-2 py-1 rounded text-white bg-red-600 hover:bg-red-700 disabled:opacity-50"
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
