import React, { useState, useEffect } from "react";
import DashboardLayout from "../../components/DashboardLayout";
import { useAuth } from "../../context/AuthContext";
import url_fetch from '../../enviroment';
import { useNavigate } from "react-router-dom";


// Datos de ejemplo para demostración. En una aplicación real, estos vendrían de una API.
const initialJobApplications = [
    {
        "ApplicationJobId": 1,
        "JobId": 1,
        "JobName": "Desarrollador Backend",
        "CVId": 1,
        "ApplicationDate": "2025-06-17T21:48:01",
        "ApplicationStatus": 1, // 1 = Postulado
        "LastUpdateDate": "2025-06-17T21:48:01",
        "CompanyName": "TechSolutions",
        "Location": "Ciudad de Guatemala"
    },
    {
        "ApplicationJobId": 2,
        "JobId": 2,
        "JobName": "Diseñador UX/UI",
        "CVId": 2,
        "ApplicationDate": "2025-06-15T10:00:00",
        "ApplicationStatus": 2, // 2 = CV Visto
        "LastUpdateDate": "2025-06-16T15:30:00",
        "CompanyName": "Creative Minds",
        "Location": "Antigua Guatemala"
    },
    {
        "ApplicationJobId": 3,
        "JobId": 3,
        "JobName": "Analista de Datos",
        "CVId": 3,
        "ApplicationDate": "2025-06-10T14:20:00",
        "ApplicationStatus": 4, // 4 = Proceso Finalizado
        "LastUpdateDate": "2025-06-12T09:00:00",
        "CompanyName": "Data Insights Corp",
        "Location": "Quetzaltenango"
    }
];

export default function UserJobApplications() {
    const { user } = useAuth();

    const [applications, setApplications] = useState(initialJobApplications);
    const [mensaje, setMensaje] = useState({ text: "", type: "" });
    const navigate = useNavigate();

    // Función auxiliar para formatear cadenas de fecha
    const formatDate = (dateString) => {
        if (!dateString) return "-";
        const date = new Date(dateString);
        return date.toLocaleDateString("es-GT", {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    };

    // Función auxiliar para mapear el estado numérico a texto y clase CSS
    const getStatusDisplay = (statusNumber) => {
        let statusText = "Desconocido";
        let statusClass = "bg-gray-200 text-gray-600"; // Gris por defecto para desconocido

        switch (statusNumber) {
            case 1:
                statusText = "Postulado";
                statusClass = "bg-blue-100 text-blue-700"; // Azul para postulado
                break;
            case 2:
                statusText = "CV Visto";
                statusClass = "bg-yellow-100 text-yellow-700"; // Amarillo para CV visto
                break;
            case 3:
                statusText = "Finalista";
                statusClass = "bg-purple-100 text-purple-700"; // Morado para finalista
                break;
            case 4:
                statusText = "Proceso Finalizado";
                statusClass = "bg-red-100 text-red-700"; // Rojo para proceso finalizado (o gris si es rechazado)
                break;
            default:
                // Mantendrá "Desconocido" y la clase gris por defecto
                break;
        }
        return { text: statusText, className: statusClass };
    };

    // Función para manejar la acción de "Ver Detalles"
    const handleViewDetails = (applicationId, jobId) => {
        // Aquí puedes navegar a una página de detalles específica para la postulación
        // Por ejemplo, a una ruta como '/dashboard/aplicaciones/{applicationId}/detalles'
        // o '/dashboard/trabajos/{jobId}'
        console.log(`Ver detalles de la aplicación ID: ${applicationId} para el trabajo ID: ${jobId}`);
        navigate(`/dashboard/job-details/${jobId}`); // Ejemplo de navegación a la página de detalles del trabajo
    };

    // useEffect para cargar las postulaciones desde la API (actualmente comentado)
    useEffect(() => {
        // const fetchApplications = async () => {
        //     if (!user || !user.token) {
        //         setMensaje({ text: "Usuario no autenticado.", type: "error" });
        //         return;
        //     }
        //     try {
        //         const response = await fetch(`${url_fetch}/api/user/jobapplications`, {
        //             headers: {
        //                 'Authorization': `Bearer ${user.token}`,
        //             },
        //         });
        //         if (!response.ok) {
        //             throw new Error('Failed to fetch job applications');
        //         }
        //         const data = await response.json();
        //         setApplications(data);
        //     } catch (error) {
        //         console.error("Error al cargar las postulaciones:", error);
        //         setMensaje({ text: "Error al cargar las postulaciones.", type: "error" });
        //     }
        // };
        // if (user) {
        //     fetchApplications();
        // }
    }, [user]);


    return (
        <DashboardLayout>
            <div className="mb-6">
                <h1 className="text-2xl font-bold">Seguimiento de Postulaciones</h1>
                <p className="text-gray-600">Revisa el estado de los trabajos a los que has aplicado.</p>
            </div>

            {/* Mostrar las postulaciones */}
            <div className="overflow-x-auto">
                <table className="min-w-full border rounded-lg bg-white">
                    <thead className="bg-gray-100">
                        <tr>
                            <th className="py-2 px-4 text-left">Trabajo</th>
                            <th className="py-2 px-4 text-left">Empresa</th>
                            <th className="py-2 px-4 text-left">Ubicación</th>
                            <th className="py-2 px-4 text-center">Fecha de Aplicación</th>
                            <th className="py-2 px-4 text-center">Última Actualización</th>
                            <th className="py-2 px-4 text-center">Estado</th>
                            <th className="py-2 px-4 text-center">Acciones</th> {/* Columna de Acciones */}
                        </tr>
                    </thead>
                    <tbody>
                        {applications.length > 0 ? (
                            applications.map((app) => {
                                const statusInfo = getStatusDisplay(app.ApplicationStatus);
                                return (
                                    <tr key={app.ApplicationJobId} className="border-t">
                                        <td className="py-2 px-4">{app.JobName}</td>
                                        <td className="py-2 px-4">{app.CompanyName}</td>
                                        <td className="py-2 px-4">{app.Location}</td>
                                        <td className="py-2 px-4 text-center">{formatDate(app.ApplicationDate)}</td>
                                        <td className="py-2 px-4 text-center">{formatDate(app.LastUpdateDate)}</td>
                                        <td className="py-2 px-4 text-center">
                                            <span
                                                className={`px-2 py-1 rounded-full text-xs font-semibold ${statusInfo.className}`}
                                            >
                                                {statusInfo.text}
                                            </span>
                                        </td>
                                        <td className="py-2 px-4 text-center">
                                            <button
                                                onClick={() => handleViewDetails(app.ApplicationJobId, app.JobId)}
                                                className="px-3 py-1 bg-blue-500 text-white rounded hover:bg-blue-600 text-sm"
                                            >
                                                Ver Detalles
                                            </button>
                                        </td>
                                    </tr>
                                );
                            })
                        ) : (
                            <tr>
                                <td colSpan="7" className="py-4 px-4 text-center text-gray-500"> {/* Colspan ajustado a 7 */}
                                    No has aplicado a ningún trabajo aún.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {/* Mostrar mensaje de éxito o error */}
            {mensaje.text && (
                <div className={`mt-4 text-${mensaje.type === 'error' ? 'red' : 'green'}-500`}>
                    {mensaje.text}
                </div>
            )}
        </DashboardLayout>
    );
}