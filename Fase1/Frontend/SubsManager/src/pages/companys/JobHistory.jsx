import { useEffect, useState } from "react";
import DashboardLayout from "../../components/DashboardLayout";
import { useAuth } from "../../context/AuthContext"; // Importamos el hook de autenticación
import url_fetch from '../../enviroment';

export default function JobHistory() {
  const { companyId } = useAuth(); // Accedemos al companyId desde el contexto
  const [jobsHistory, setJobsHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Cargar historial de trabajos
  useEffect(() => {
    if (companyId) { // Asegurarnos de que tenemos un companyId antes de hacer la solicitud
      async function fetchJobsHistory() {
        try {
          const res = await fetch(`${url_fetch}/companies/${companyId}/jobs/history`);
          if (!res.ok) {
            throw new Error("No se pudieron cargar los puestos de trabajo.");
          }
          const data = await res.json();
          setJobsHistory(data);
        } catch (e) {
          setError(e.message || "Error al cargar el historial de trabajos.");
        } finally {
          setLoading(false);
        }
      }
      fetchJobsHistory();
    }
  }, [companyId]);

  return (
    <DashboardLayout>
      <h1 className="text-2xl font-bold text-green-800 mb-4">Historial de Puestos de Trabajo</h1>

      {loading ? (
        <p>Cargando historial de puestos de trabajo...</p>
      ) : error ? (
        <p className="text-red-600 mb-4">{error}</p>
      ) : jobsHistory.length === 0 ? (
        <p>No hay puestos de trabajo publicados en el historial.</p>
      ) : (
        <table className="w-full text-left border">
          <thead className="bg-gray-200">
            <tr>
              <th className="p-2">Nombre del Puesto</th>
              <th className="p-2">Estado</th>
              <th className="p-2">Fecha de Publicación</th>
            </tr>
          </thead>
          <tbody>
            {jobsHistory.map(job => (
              <tr key={job.JobId} className="border-t">
                <td className="p-2">{job.JobName}</td>
                <td className="p-2">{job.State}</td>
                <td className="p-2">{job.PublicationDate}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </DashboardLayout>
  );
}
