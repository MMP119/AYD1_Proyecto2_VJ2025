import { useEffect, useState, useMemo } from "react";
import { Dialog } from "@headlessui/react";
import DashboardLayout from "../../components/DashboardLayout";
import url_fetch from '../../enviroment';
import { useAuth } from "../../context/AuthContext";

// Ejemplo de cómo es un objeto de jobOffers (para referencia y desarrollo)
const exampleJobOffers = [
    {
        "JobId": 1,
        "CompanyId": 1,
        "AreaId": 1,
        "AreaName": "Desarrollo de Software",
        "JobName": "Desarrollador Backend",
        "Location": "Ciudad de Guatemala",
        "Salary": "5000.00",
        "TypeOfContract": "indefinite",
        "WorkDay": "full time",
        "Mode": "in person",
        "Description": "Desarrollo de servicios backend",
        "PublicationDate": "2025-06-17T21:48:01",
        "State": "active",
        "CompanyName": "Empresa Ejemplo",
        "Requirements": {
            "MinimumEducation": "Ingeniería en Sistemas",
            "YearsOfExperience": 3,
            "languages": "Inglés, Español",
            "MinimunAge": 22,
            "MaximunAge": 35
        }
    }
];

export default function UserJobOffers() {
    const { user } = useAuth();
    const [jobOffers, setJobOffers] = useState([]);
    const [busqueda, setBusqueda] = useState("");
    const [area, setArea] = useState("todas");
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedJob, setSelectedJob] = useState(null);
    const [cvFile, setCvFile] = useState(null);

    // useEffect para traer los datos del endpoint /jobs
    useEffect(() => {
        fetch(`${url_fetch}/jobs`)
            .then(res => {
                if (!res.ok) throw new Error("Error al obtener ofertas");
                return res.json();
            })
            .then(data => setJobOffers(data))
            .catch(err => {
                console.error(err);
                setJobOffers([]); // O puedes mostrar un mensaje de error
            });
    }, []);

    // Filtrar por nombre y por AreaName
    const ofertasFiltradas = useMemo(() => {
        return jobOffers.filter(o =>
            o.JobName.toLowerCase().includes(busqueda.toLowerCase()) &&
            (area === "todas" || o.AreaName === area)
        );
    }, [busqueda, area, jobOffers]);

    const openModal = (job) => {
        setSelectedJob(job);
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setSelectedJob(null);
        setCvFile(null);
    };

    const handleFileChange = (event) => {
        setCvFile(event.target.files[0]);
    };

    const handleApply = async () => {
        if (!selectedJob || !cvFile) {
            alert("Por favor, selecciona un CV para aplicar.");
            return;
        }

        // 0. Validar si ya existe una postulación antes de subir el CV
        try {
            const checkRes = await fetch(`${url_fetch}/jobs/${selectedJob.JobId}/applications/check?user_id=${user.id}`);
            if (checkRes.ok) {
                const checkData = await checkRes.json();
                if (checkData.exists) {
                    alert("Ya has aplicado a este trabajo.");
                    return;
                }
            }
        } catch (error) {
            alert("Error al validar postulación: " + error.message);
            return;
        }

        // 1. Subir el CV
        const formData = new FormData();
        formData.append("file", cvFile);

        let cvId = null;
        try {
            const uploadRes = await fetch(`${url_fetch}/users/${user.id}/cv`, {
                method: "POST",
                body: formData,
            });
            if (!uploadRes.ok) {
                throw new Error("Error al subir el CV");
            }
            const uploadData = await uploadRes.json();
            cvId = uploadData.CVId;
        } catch (error) {
            alert("Error al subir el CV: " + error.message);
            return;
        }

        // 2. Aplicar a la oferta
        try {
            const applyRes = await fetch(`${url_fetch}/jobs/${selectedJob.JobId}/applications`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    UserId: user.id,
                    CVId: cvId,
                }),
            });
        
            if (!applyRes.ok) {
                const errorData = await applyRes.json();
                if (errorData.detail) {
                    throw new Error(errorData.detail);
                }
                throw new Error("Problemas al aplicar a la oferta");
            }
            alert(`¡Aplicación para ${selectedJob.JobName} enviada con éxito!`);
            closeModal();
        } catch (error) {
            alert("Error al aplicar a la oferta: " + error.message);
        }
    };

    return (
        <DashboardLayout>
            <div className="mb-6">
                <h1 className="text-2xl font-bold">Ofertas de trabajo</h1>
                <p className="text-gray-600">Aquí se muestran todas las posibles ofertas de trabajo a las que puedes aplicar.</p>
            </div>

            {/* Filtros */}
            <div className="flex flex-wrap gap-4 mb-6">
                <input
                    type="text"
                    placeholder="Buscar por nombre de puesto"
                    className="border px-3 py-2 rounded-md"
                    value={busqueda}
                    onChange={(e) => setBusqueda(e.target.value)}
                />
                <select
                    className="border px-3 py-2 rounded-md"
                    value={area}
                    onChange={(e) => setArea(e.target.value)}
                >
                    <option value="todas">Todas las áreas</option>
                    {[...new Set(jobOffers.map(o => o.AreaName))].map(areaName => (
                        <option key={areaName} value={areaName}>{areaName}</option>
                    ))}
                </select>
            </div>

            {/* Lista de ofertas */}
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {ofertasFiltradas.map((oferta, idx) => (
                    <div key={idx} className="border rounded-lg p-4 shadow-sm bg-white">
                        <h2 className="text-lg font-semibold">{oferta.JobName}</h2>
                        <p className="text-gray-600 mb-2">Empresa: {oferta.CompanyName}</p>
                        <p className="text-sm text-gray-500 mb-2">Área: {oferta.AreaName}</p>
                        <p className="text-sm text-gray-500 mb-2">Ubicación: {oferta.Location}</p>
                        <p className="text-sm text-gray-700 mb-2">Salario: Q{oferta.Salary}</p>
                        <button
                            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
                            onClick={() => openModal(oferta)}
                        >
                            Aplicar
                        </button>
                    </div>
                ))}
            </div>

            {/* Modal de Detalle de Oferta */}
            <Dialog open={isModalOpen} onClose={closeModal} className="relative z-50">
                <div className="fixed inset-0 bg-black/30" aria-hidden="true" />
                <div className="fixed inset-0 flex w-screen items-center justify-center p-4">
                    <Dialog.Panel className="w-full max-w-lg rounded bg-white p-6 shadow-xl">
                        {selectedJob && (
                            <>
                                <Dialog.Title className="text-2xl font-bold mb-4">{selectedJob.JobName}</Dialog.Title>
                                <p className="text-gray-700 mb-2"><strong>Empresa:</strong> {selectedJob.CompanyName}</p>
                                <p className="text-gray-700 mb-2"><strong>Área:</strong> {selectedJob.AreaName}</p>
                                <p className="text-gray-700 mb-2"><strong>Ubicación:</strong> {selectedJob.Location}</p>
                                <p className="text-gray-700 mb-2"><strong>Salario:</strong> Q{selectedJob.Salary}</p>
                                <p className="text-gray-700 mb-2"><strong>Tipo de Contrato:</strong> {selectedJob.TypeOfContract === "indefinite" ? "Indefinido" : "Plazo fijo"}</p>
                                <p className="text-gray-700 mb-2"><strong>Jornada:</strong> {selectedJob.WorkDay === "full time" ? "Tiempo completo" : "Medio tiempo"}</p>
                                <p className="text-gray-700 mb-2"><strong>Modalidad:</strong> {selectedJob.Mode === "remote" ? "Remoto" : selectedJob.Mode === "hybrid" ? "Híbrido" : "Presencial"}</p>
                                <p className="text-gray-700 mb-4"><strong>Descripción:</strong> {selectedJob.Description}</p>

                                <h3 className="text-lg font-semibold mb-2">Requisitos:</h3>
                                <ul className="list-disc list-inside mb-4 text-gray-700">
                                    <li><strong>Educación Mínima:</strong> {selectedJob.Requirements?.MinimumEducation}</li>
                                    <li><strong>Años de Experiencia:</strong> {selectedJob.Requirements?.YearsOfExperience}</li>
                                    <li><strong>Idiomas:</strong> {selectedJob.Requirements?.languages}</li>
                                    <li><strong>Edad:</strong> {selectedJob.Requirements?.MinimunAge} - {selectedJob.Requirements?.MaximunAge} años</li>
                                </ul>

                                <div className="mt-4">
                                    <label htmlFor="cv-upload" className="block text-gray-700 font-semibold mb-2">Subir CV (PDF):</label>
                                    <input
                                        type="file"
                                        id="cv-upload"
                                        accept=".pdf"
                                        onChange={handleFileChange}
                                        className="block w-full text-sm text-gray-900 border border-gray-300 rounded-lg cursor-pointer bg-gray-50 focus:outline-none"
                                    />
                                    {cvFile && <p className="text-sm text-gray-500 mt-1">Archivo seleccionado: {cvFile.name}</p>}
                                </div>

                                <div className="mt-6 flex justify-end gap-3">
                                    <button
                                        type="button"
                                        className="px-4 py-2 rounded bg-gray-200 text-gray-800 hover:bg-gray-300"
                                        onClick={closeModal}
                                    >
                                        Cerrar
                                    </button>
                                    <button
                                        type="button"
                                        className="px-4 py-2 rounded bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50"
                                        onClick={handleApply}
                                        disabled={!cvFile}
                                    >
                                        Aplicar
                                    </button>
                                </div>
                            </>
                        )}
                    </Dialog.Panel>
                </div>
            </Dialog>
        </DashboardLayout>
    );
}