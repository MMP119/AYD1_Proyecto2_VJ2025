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
  const [applicationDetails, setApplicationDetails] = useState(null);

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

  // Obtener detalles de la aplicación
  const handleViewApplication = async (applicationJobId) => {
    try {
      const res = await fetch(`${url_fetch}/companies/${companyId}/applications/${applicationJobId}`);
      if (!res.ok) {
        throw new Error("No se pudo obtener el detalle de la aplicación.");
      }
      const data = await res.json();
      setApplicationDetails(data); // Guardamos los detalles de la aplicación
    } catch (e) {
      setError(e.message || "Error al obtener los detalles de la aplicación.");
    }
  };

  // Función para cambiar el estado de la aplicación
  const handleChangeState = async (applicationId, newState) => {
    try {
      const res = await fetch(`${url_fetch}/companies/${companyId}/applications/${applicationId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ ApplicationStatus: newState }),
      });

      if (res.ok) {
        // Actualiza el estado de la aplicación localmente
        setApplications(prev =>
          prev.map(application =>
            application.ApplicationJobId === applicationId
              ? { ...application, ApplicationStatus: newState }
              : application
          )
        );
      } else {
        setError("No se pudo actualizar el estado de la aplicación.");
      }
    } catch (e) {
      setError("Error al cambiar el estado.");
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
                <th className="p-2">Acción</th>
              </tr>
            </thead>
            <tbody>
              {applications.map(application => (
                <tr key={application.ApplicationJobId} className="border-t">
                  <td className="p-2">{application.ApplicationDate}</td>
                  <td className="p-2">{`${application.Name} ${application.LastName}`}</td>
                  <td className="p-2">{application.JobName}</td>
                  <td className="p-2">
                    {/* Botón para ver detalles de la aplicación */}
                    <button
                      onClick={() => handleViewApplication(application.ApplicationJobId)}
                      className="px-2 py-1 bg-blue-500 text-white rounded hover:bg-blue-600 mr-2"
                    >
                      Ver Detalles
                    </button>

                    {/* Botones para cambiar el estado */}
                    <button
                      onClick={() => handleChangeState(application.ApplicationJobId, "CV visto")}
                      className="px-2 py-1 bg-yellow-500 text-white rounded hover:bg-yellow-600 mr-2"
                    >
                      CV Visto
                    </button>

                    <button
                      onClick={() => handleChangeState(application.ApplicationJobId, "Finalista")}
                      className="px-2 py-1 bg-green-500 text-white rounded hover:bg-green-600 mr-2"
                    >
                      Finalista
                    </button>

                    <button
                      onClick={() => handleChangeState(application.ApplicationJobId, "No apto")}
                      className="px-2 py-1 bg-red-500 text-white rounded hover:bg-red-600"
                    >
                      No Apto
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Mostrar los detalles de la aplicación seleccionada */}
      {applicationDetails && (
        <div className="mt-6 p-4 border rounded-xl bg-gray-100">
          <h3 className="text-lg font-bold">Detalles de la Aplicación</h3>
          <p><strong>Nombre del Aplicante:</strong> {`${applicationDetails.Name} ${applicationDetails.LastName}`}</p>
          <p><strong>Puesto Aplicado:</strong> {applicationDetails.JobName}</p>
          <p><strong>Fecha de Aplicación:</strong> {applicationDetails.ApplicationDate}</p>
          <p><strong>Correo:</strong> {applicationDetails.Email}</p>
          <p><strong>Ubicación:</strong> {applicationDetails.Location}</p>
          <p><strong>Salario:</strong> {applicationDetails.Salary}</p>
          <a href={applicationDetails.PathArchive} target="_blank" className="text-blue-600 hover:underline">Ver CV</a>
        </div>
      )}
    </DashboardLayout>
  );
}
