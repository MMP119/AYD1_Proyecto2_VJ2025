import { useEffect, useState } from "react";
import DashboardLayout from "../../components/DashboardLayout";
import { useAuth } from "../../context/AuthContext";
import url_fetch from '../../enviroment';

export default function JobHistory() {
  const { user } = useAuth();
  const [jobsHistory, setJobsHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [finalizing, setFinalizing] = useState({}); // track finalize loading per job
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (user) {
      async function fetchJobsHistory() {
        try {
          const res = await fetch(`${url_fetch}/companies/${user.id}/jobs/history`);
          if (!res.ok) throw new Error("No se pudieron cargar los puestos de trabajo.");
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
  }, [user]);

  const handleFinalize = async (jobId) => {
    if (!user) return;
    setMessage("");
    setError("");
    setFinalizing(prev => ({ ...prev, [jobId]: true }));
    try {
      const res = await fetch(
        `${url_fetch}/companies/${user.id}/jobs/${jobId}/finalize`,
        { method: 'POST' }
      );
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.detail || 'Error al finalizar proceso');
      }
      const result = await res.json();
      // update state
      setJobsHistory(prev => prev.map(job => job.JobId === jobId ? { ...job, State: 'finalized' } : job));
      setMessage(`Puesto ${jobId} finalizado.`);
    } catch (e) {
      setError(e.message);
    } finally {
      setFinalizing(prev => ({ ...prev, [jobId]: false }));
    }
  };

  return (
    <DashboardLayout>
      <h1 className="text-2xl font-bold text-green-800 mb-4">Historial de Puestos de Trabajo</h1>
      {loading ? (
        <p>Cargando historial de puestos de trabajo...</p>
      ) : error ? (
        <p className="text-red-600 mb-4">{error}</p>
      ) : (
        <>
          {message && <p className="text-green-600 mb-4">{message}</p>}
          {jobsHistory.length === 0 ? (
            <p>No hay puestos de trabajo publicados en el historial.</p>
          ) : (
            <table className="w-full text-left border">
              <thead className="bg-gray-200">
                <tr>
                  <th className="p-2">Nombre del Puesto</th>
                  <th className="p-2">Estado</th>
                  <th className="p-2">Fecha de Publicación</th>
                  <th className="p-2">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {jobsHistory.map(job => (
                  <tr key={job.JobId} className="border-t">
                    <td className="p-2">{job.JobName}</td>
                    <td className="p-2 capitalize">{job.State}</td>
                    <td className="p-2">{new Date(job.PublicationDate).toLocaleString()}</td>
                    <td className="p-2">
                      {job.State === 'active' ? (
                        <button
                          onClick={() => handleFinalize(job.JobId)}
                          disabled={finalizing[job.JobId]}
                          className="px-3 py-1 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
                        >
                          {finalizing[job.JobId] ? 'Finalizando...' : 'Finalizar'}
                        </button>
                      ) : (
                        <span className="text-gray-500">-</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </>
      )}
    </DashboardLayout>
  );
}
