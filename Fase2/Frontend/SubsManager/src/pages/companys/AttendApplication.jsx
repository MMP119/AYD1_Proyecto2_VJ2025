import { ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import DashboardLayout from "../../components/DashboardLayout";
import url_fetch from '../../enviroment';
import { useAuth } from "../../context/AuthContext";

export default function Dashboard() {
  const { user } = useAuth();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [applicationDetails, setApplicationDetails] = useState(null);
  // report state
  const [reporting, setReporting] = useState({});
  const [reportModal, setReportModal] = useState(null);
  const [reportData, setReportData] = useState({ category: "", reason: "" });
  const [reportError, setReportError] = useState("");
  const [reportSuccess, setReportSuccess] = useState("");

  useEffect(() => {
    if (user) {
      async function fetchApplications() {
        try {
          const res = await fetch(`${url_fetch}/companies/${user.id}/applications`);
          if (!res.ok) throw new Error("No se pudieron cargar las aplicaciones.");
          const data = await res.json();
          // Verificar reporte para cada aplicación
          const appsWithReport = await Promise.all(
            data.map(async (app) => {
              console.log(app);
              const chk = await fetch(
                `${url_fetch}/companies/${user.id}/users/${app.UserId}/report-exists`
              );
              const exists = chk.ok ? await chk.json() : false;
              return { ...app, Reported: exists };
            })
          );
          setApplications(appsWithReport);
        } catch (e) {
          setError(e.message || "Error al cargar las aplicaciones.");
        } finally {
          setLoading(false);
        }
      }
      fetchApplications();
    }
  }, [user]);

  const handleViewApplication = async (applicationJobId) => {
    try {
      const res = await fetch(`${url_fetch}/companies/${user.id}/applications/${applicationJobId}`);
      if (!res.ok) throw new Error("No se pudo obtener el detalle de la aplicación.");
      const data = await res.json();
      setApplicationDetails(data);
    } catch (e) {
      setError(e.message || "Error al obtener los detalles de la aplicación.");
    }
  };

  const handleChangeState = async (applicationId, newState) => {
    try {
      const res = await fetch(`${url_fetch}/companies/${user.id}/applications/${applicationId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ApplicationStatus: newState }),
      });
      if (res.ok) {
        setApplications(prev => prev.map(app =>
          app.ApplicationJobId === applicationId ? { ...app, ApplicationStatus: Number(newState) } : app
        ));
        if (applicationDetails && applicationDetails.ApplicationJobId === applicationId) {
          setApplicationDetails(prev => ({ ...prev, ApplicationStatus: Number(newState) }));
        }
      } else {
        setError("No se pudo actualizar el estado de la aplicación.");
      }
    } catch {
      setError("Error al cambiar el estado.");
    }
  };

  const openReport = (job) => {
    setReportModal(job);
    setReportData({ category: "", reason: "" });
    setReportError("");
    setReportSuccess("");
  };
  const closeReport = () => setReportModal(null);

  const handleReportChange = (e) => {
    const { name, value } = e.target;
    setReportData(prev => ({ ...prev, [name]: value }));
  };

  const handleReportSubmit = async () => {
    if (!reportModal) return;
    const id = reportModal.ApplicationJobId;
    setReporting(prev => ({ ...prev, [id]: true }));
    setReportError("");
    setReportSuccess("");
    try {
      const res = await fetch(
        `${url_fetch}/companies/${user.id}/applications/${id}/report-user`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(reportData)
        }
      );
      if (!res.ok) throw new Error((await res.json()).detail || 'Error al reportar');
      await res.json();
      // mark reported
      setApplications(prev => prev.map(app =>
        app.ApplicationJobId === id ? { ...app, Reported: true } : app
      ));
      setReportSuccess('Reporte enviado correctamente.');
      closeReport();
    } catch (e) {
      setReportError(e.message);
    } finally {
      setReporting(prev => ({ ...prev, [id]: false }));
    }
  };

  return (
    <DashboardLayout>
      <div className="relative overflow-hidden rounded-xl bg-gradient-to-r from-green-200 via-green-100 to-white p-6 shadow-lg border border-green-300">
        <div className="flex items-center space-x-4">
          <div className="bg-green-600 text-white p-3 rounded-full shadow-md">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-green-800">¡Bienvenid@ al dashboard de compañías!</h1>
            <p className="text-green-700 text-sm mt-1">Aquí puedes revisar y administrar aplicaciones.</p>
          </div>
        </div>
      </div>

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
                <th className="p-2">Aplicante</th>
                <th className="p-2">Puesto</th>
                <th className="p-2">Estado</th>
                <th className="p-2">Acción</th>
              </tr>
            </thead>
            <tbody>
              {applications.map(app => (
                <tr key={app.ApplicationJobId} className="border-t">
                  <td className="p-2">{new Date(app.ApplicationDate).toLocaleString()}</td>
                  <td className="p-2">{`${app.Name} ${app.LastName}`}</td>
                  <td className="p-2">{app.JobName}</td>
                  <td className="p-2">{app.ApplicationState}</td>
                  <td className="p-2">
                    <button onClick={() => handleViewApplication(app.ApplicationJobId)} className="px-2 py-1 bg-blue-500 text-white rounded hover:bg-blue-600 mr-2">Ver Detalles</button>
                    {app.ApplicationStatus === 1 && <button onClick={() => handleChangeState(app.ApplicationJobId, "2")} className="px-2 py-1 bg-yellow-500 text-white rounded hover:bg-yellow-600 mr-2">CV Visto</button>}
                    {app.ApplicationStatus === 2 && <><button onClick={() => handleChangeState(app.ApplicationJobId, "3")} className="px-2 py-1 bg-green-500 text-white rounded hover:bg-green-600 mr-2">Finalista</button><button onClick={() => handleChangeState(app.ApplicationJobId, "4")} className="px-2 py-1 bg-red-500 text-white rounded hover:bg-red-600">No Apto</button></>}
                    {app.ApplicationStatus === 4 && !app.Reported && (
                      <button onClick={() => openReport(app)} className="px-2 py-1 bg-orange-500 text-white rounded hover:bg-orange-600">Reportar Usuario</button>
                    )}
                    {app.ApplicationStatus === 4 && app.Reported && (
                      <span className="px-2 py-1 bg-gray-300 text-gray-700 rounded">USUARIO REPORTADO</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Detalles de aplicación */}
      {applicationDetails && (
        <div className="mt-6 p-4 border rounded-xl bg-gray-100">
          <h3 className="text-lg font-bold">Detalles</h3>
          <p><strong>Aplicante:</strong> {`${applicationDetails.Name} ${applicationDetails.LastName}`}</p>
          <p><strong>Puesto:</strong> {applicationDetails.JobName}</p>
          <p><strong>Fecha:</strong> {new Date(applicationDetails.ApplicationDate).toLocaleString()}</p>
          <p><strong>Estado:</strong> {applicationDetails.ApplicationState}</p>
          <p><strong>Correo:</strong> {applicationDetails.Email}</p>
          <p><strong>Ubicación:</strong> {applicationDetails.Location}</p>
          <p><strong>Salario:</strong> Q{applicationDetails.Salary}</p>
          <a href={`${url_fetch}/applications/${applicationDetails.ApplicationJobId}/cv/download`} target="_blank" rel="noopener" className="inline-block mt-3 px-5 py-1 bg-green-600 text-white rounded hover:bg-green-700">Descargar CV</a>
        </div>
      )}

      {/* Modal Reportar Usuario */}
      {reportModal && (
        <div className="fixed inset-0 flex items-center justify-center bg-black/30 z-50">
          <div className="bg-white p-6 rounded shadow max-w-md w-full">
            <h3 className="text-lg font-bold mb-4">Reportar Usuario</h3>
            <p className="text-center text-sm text-gray-600 mb-1">(Solo disponible una vez)</p>
            {reportError && <p className="text-red-600 mb-2">{reportError}</p>}
            {reportSuccess && <p className="text-green-600 mb-2">{reportSuccess}</p>}
            <div className="space-y-4">
              <div className="flex flex-col">
                <label className="font-medium">Categoría</label>
                <input type="text" name="category" value={reportData.category} onChange={handleReportChange} className="p-2 border rounded" />
              </div>
              <div className="flex flex-col">
                <label className="font-medium">Motivo</label>
                <textarea name="reason" value={reportData.reason} onChange={handleReportChange} className="p-2 border rounded" />
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-4">
              <button onClick={closeReport} className="px-4 py-2 bg-gray-200 rounded hover:bg-gray-300">Cancelar</button>
              <button onClick={handleReportSubmit} disabled={reporting[reportModal.ApplicationJobId]} className="px-4 py-2 bg-orange-500 text-white rounded hover:bg-orange-600 disabled:opacity-50">
                {reporting[reportModal.ApplicationJobId] ? 'Enviando...' : 'Enviar Reporte'}
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
