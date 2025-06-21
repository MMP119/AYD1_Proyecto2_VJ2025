import React, { useState, useEffect } from "react";
import DashboardLayout from "../../components/DashboardLayout";
import { useAuth } from "../../context/AuthContext";
import url_fetch from '../../enviroment';
import { useNavigate } from "react-router-dom";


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
    }
];

export default function UserJobApplications() {
    const { user } = useAuth();

    const [applications, setApplications] = useState([]);
    const [mensaje, setMensaje] = useState({ text: "", type: "" });
    const [loading, setLoading] = useState(true); // Nuevo estado de carga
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
                statusClass = "bg-blue-100 text-blue-700";
                break;
            case 2:
                statusText = "CV Visto";
                statusClass = "bg-yellow-100 text-yellow-700";
                break;
            case 3:
                statusText = "Finalista";
                statusClass = "bg-purple-100 text-purple-700";
                break;
            case 4:
                statusText = "Proceso Finalizado";
                statusClass = "bg-red-100 text-red-700";
                break;
            default:
                break;
        }
        return { text: statusText, className: statusClass };
    };


    // useEffect para cargar las postulaciones desde la API
    useEffect(() => {
        const fetchApplications = async () => {
            if (!user || !user.id) {
                setMensaje({ text: "Usuario no autenticado.", type: "error" });
                setLoading(false); // Detener la carga si no hay usuario
                return;
            }
            try {
                setLoading(true); // Iniciar la carga
                const response = await fetch(`${url_fetch}/users/${user.id}/applications`);
                if (!response.ok) {
                    throw new Error('Error al obtener las postulaciones');
                }
                const data = await response.json();
                setApplications(data);
            } catch (error) {
                console.error("Error al cargar las postulaciones:", error);
                setMensaje({ text: "Error al cargar las postulaciones.", type: "error" });
            } finally {
                setLoading(false); // Siempre detener la carga al finalizar la operación
            }
        };
        if (user && user.id) {
            fetchApplications();
        } else {
            setLoading(false);
            setApplications([]);
        }
    }, [user]);

    // Función para eliminar una postulación
    const handleDeleteApplication = async (applicationId) => {
        if (!user || !user.id) return;
        if (!window.confirm("¿Estás seguro de eliminar esta postulación?")) return;
        try {
            const response = await fetch(
                `${url_fetch}/users/${user.id}/applications/${applicationId}`,
                { method: "DELETE" }
            );
            if (!response.ok) {
                throw new Error("No se pudo eliminar la postulación.");
            }
            setApplications(applications.filter(app => app.ApplicationJobId !== applicationId));
            setMensaje({ text: "Postulación eliminada correctamente.", type: "success" });
        } catch (error) {
            setMensaje({ text: "Error al eliminar la postulación.", type: "error" });
        }
    };

    return (
        <DashboardLayout>
            <div className="mb-6">
                <h1 className="text-2xl font-bold">Seguimiento de Postulaciones</h1>
                <p className="text-gray-600">Revisa el estado de los trabajos a los que has aplicado.</p>
            </div>

            {/* Mensaje de carga o tabla de postulaciones */}
            {loading ? (
                <div className="text-center py-8 text-gray-500">
                    Cargando postulaciones...
                </div>
            ) : (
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
                                <th className="py-2 px-4 text-center">Acciones</th>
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
                                                    onClick={() => handleDeleteApplication(app.ApplicationJobId)}
                                                    className="px-3 py-1 bg-red-500 text-white rounded hover:bg-red-600 text-sm"
                                                >
                                                    Eliminar
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })
                            ) : (
                                <tr>
                                    <td colSpan="7" className="py-4 px-4 text-center text-gray-500">
                                        No has aplicado a ningún trabajo aún.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            )}


            {/* Mostrar mensaje de éxito o error */}
            {mensaje.text && (
                <div className={`mt-4 text-${mensaje.type === 'error' ? 'red' : 'green'}-500`}>
                    {mensaje.text}
                </div>
            )}
        </DashboardLayout>
    );
}