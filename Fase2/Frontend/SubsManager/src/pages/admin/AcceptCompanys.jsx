import { useEffect, useState } from "react";
import DashboardLayout from "../../components/DashboardLayout";
import url_fetch from '../../enviroment';

export default function CompanyApproval() {
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);
  const [error, setError] = useState("");

  // Cargar empresas pendientes
  useEffect(() => {
    async function fetchPending() {
      try {
        const res = await fetch(`${url_fetch}/companies/pending`);
        const data = await res.json();
        setCompanies(data);
      } catch (e) {
        setError("No se pudieron cargar las empresas pendientes.");
      } finally {
        setLoading(false);
      }
    }
    fetchPending();
  }, []);

  // Aprobar o rechazar empresa
  const handleDecision = async (companyId, approved) => {
    setError("");
    setProcessingId(companyId);
    try {
      const res = await fetch(
        `${url_fetch}/companies/${companyId}/decision`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ approved })
        }
      );
      if (res.ok) {
        // Eliminar de la lista una vez procesada
        setCompanies(prev => prev.filter(c => c.CompanyId !== companyId));
      } else {
        const data = await res.json();
        setError(data.message || "Error al procesar la solicitud.");
      }
    } catch {
      setError("Error de red. Intenta nuevamente.");
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <DashboardLayout>
      <h1 className="text-2xl font-bold mb-4">Aprobación de Empresas</h1>

      {loading ? (
        <p>Cargando empresas pendientes...</p>
      ) : error ? (
        <p className="text-red-600 mb-4">{error}</p>
      ) : companies.length === 0 ? (
        <p>No hay empresas pendientes de aprobación.</p>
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
              <th className="p-2">Acciones</th>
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
                <td className="p-2 space-x-2">
                  <button
                    onClick={() => handleDecision(company.CompanyId, true)}
                    disabled={processingId === company.CompanyId}
                    className="px-2 py-1 rounded text-white bg-green-600 hover:bg-green-700 disabled:opacity-50"
                  >
                    Aceptar
                  </button>
                  <button
                    onClick={() => handleDecision(company.CompanyId, false)}
                    disabled={processingId === company.CompanyId}
                    className="px-2 py-1 rounded text-white bg-red-600 hover:bg-red-700 disabled:opacity-50"
                  >
                    Rechazar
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
