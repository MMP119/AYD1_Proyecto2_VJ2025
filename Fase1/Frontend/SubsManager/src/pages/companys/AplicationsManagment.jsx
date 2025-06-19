import { ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import DashboardLayout from "../../components/DashboardLayout";
import url_fetch from '../../enviroment';
import { useAuth } from "../../context/AuthContext"; // Importamos el hook de autenticación

export default function Dashboard() {
  const { companyId } = useAuth(); // Accedemos al companyId desde el contexto
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Cargar aplicaciones recibidas
  useEffect(() => {
    if (companyId) { // Asegurarnos de que tenemos un companyId antes de hacer la solicitud
      async function fetchApplications() {
        try {
          const res = await fetch(`${url_fetch}/companies/${companyId}/applications`);
          if (!res.ok) {
            throw new Error("No se pudieron cargar las aplicaciones.");
          }
          const data = await res.json();
          setApplications(data);
        } catch (e) {
          setError(e.message || "Error al cargar las aplicaciones.");
        } finally {
          setLoading(false);
        }
      }
      fetchApplications();
    }
  }, [companyId]);

  return (
    <DashboardLayout>
      <div className="relative overflow-hidden rounded-xl bg-gradient-to-r from-green-200 via-green-100 to-white p-6 shadow-lg border border-green-300">
        <div className="flex items-center space-x-4">
          <div className="bg-green-600 text-white p-3 rounded-full shadow-md">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-green-800">
              ¡Bienvenid@ al dashboard de compañías!
            </h1>
            <p className="text-green-700 text-sm mt-1">
              Aquí puedes revisar y administrar usuarios y suscripciones.
            </p>
          </div>
        </div>
      </div>

      {/* Sección de aplicaciones recientes */}
      <div className="mt-6">
        <h2 className="text-xl font-bold text-green-800 mb-4">Aplicaciones Recientes</h2>

        {loading ? (
          <p>Cargando aplicaciones...</p>
        ) : error ? (
          <p className="text-red-600 mb-4">{error}</p>
        ) : applications.length === 0 ? (
          <p>No hay aplicaciones recientes.</p>
        ) : (
          <table className="w-full text-left border">
            <thead className="bg-gray-200">
              <tr>
                <th className="p-2">Fecha</th>
                <th className="p-2">Nombre del Aplicante</th>
                <th className="p-2">Puesto al que aplicó</th>
              </tr>
            </thead>
            <tbody>
              {applications.map(application => (
                <tr key={application.ApplicationJobId} className="border-t">
                  <td className="p-2">{application.ApplicationDate}</td>
                  <td className="p-2">{`${application.Name} ${application.LastName}`}</td>
                  <td className="p-2">{application.JobName}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </DashboardLayout>
  );
}
