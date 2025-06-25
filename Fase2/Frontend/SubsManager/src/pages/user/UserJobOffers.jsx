import { useEffect, useState, useMemo } from "react";
import { Dialog } from "@headlessui/react";
import DashboardLayout from "../../components/DashboardLayout";
import url_fetch from '../../enviroment';
import { useAuth } from "../../context/AuthContext";

export default function UserJobOffers() {
    const { user } = useAuth();
    const [jobOffers, setJobOffers] = useState([]);
    const [busqueda, setBusqueda] = useState("");
    const [area, setArea] = useState("todas");
    // NUEVOS ESTADOS PARA FILTROS
    const [fecha, setFecha] = useState("todas");
    const [ubicacion, setUbicacion] = useState("todas");
    const [jornada, setJornada] = useState("todas");
    const [modalidad, setModalidad] = useState("todas");
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedJob, setSelectedJob] = useState(null);
    const [cvFile, setCvFile] = useState(null);

    useEffect(() => {
        fetch(`${url_fetch}/jobs`)
            .then(res => {
                if (!res.ok) throw new Error("Error al obtener ofertas");
                return res.json();
            })
            .then(data => setJobOffers(data))
            .catch(err => {
                console.error(err);
                setJobOffers([]);
            });
    }, []);

    // Filtrar y ordenar: urgentes ('Yes') primero
    const ofertasOrdenadas = useMemo(() => {
        const filtradas = jobOffers.filter(o =>
            o.JobName.toLowerCase().includes(busqueda.toLowerCase()) &&
            (area === "todas" || o.AreaName === area) &&
            (ubicacion === "todas" || o.Location === ubicacion) &&
            (jornada === "todas" || o.WorkDay === jornada) &&
            (modalidad === "todas" || o.Mode === modalidad) &&
            (
                fecha === "todas" ||
                (fecha === "hoy" && new Date(o.PublicationDate).toDateString() === new Date().toDateString()) ||
                (fecha === "ultimos7" && (new Date() - new Date(o.PublicationDate)) / (1000 * 60 * 60 * 24) <= 7) ||
                (fecha === "ultimoMes" && (new Date() - new Date(o.PublicationDate)) / (1000 * 60 * 60 * 24) <= 30) ||
                (fecha === "ultimoAño" && (new Date() - new Date(o.PublicationDate)) / (1000 * 60 * 60 * 24) <= 365)
            )
        );
        return [...filtradas].sort((a, b) => {
            if (a.IsUrgent === 'Yes' && b.IsUrgent !== 'Yes') return -1;
            if (a.IsUrgent !== 'Yes' && b.IsUrgent === 'Yes') return 1;
            return 0;
        });
    }, [busqueda, area, ubicacion, jornada, modalidad, fecha, jobOffers]);

    const openModal = (job) => {
        setSelectedJob(job);
        setIsModalOpen(true);
    };
    const closeModal = () => {
        setIsModalOpen(false);
        setSelectedJob(null);
        setCvFile(null);
    };

    const handleFileChange = (e) => setCvFile(e.target.files[0]);


    //Para descargar la oferta de trabajo
    const handleDownload = async () => {
        //GET /jobs/{JobId}/print-pdf
        if (!selectedJob) {
            alert("Por favor, selecciona una oferta para descargar.");
            return;
        }
        try {
            const response = await fetch(`${url_fetch}/jobs/${selectedJob.JobId}/print-pdf`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/pdf',
                },
            });

            if (!response.ok) {
                throw new Error("Error al descargar la oferta de trabajo");
            }

            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `${selectedJob.JobName}.pdf`;
            document.body.appendChild(a);
            a.click();
            a.remove();
        } catch (error) {
            console.error("Error al descargar la oferta de trabajo:", error);
            alert("Error al descargar la oferta de trabajo: " + error.message);
        }
    }

    const handleApply = async () => {
        if (!selectedJob || !cvFile) {
            alert("Por favor, selecciona un CV para aplicar.");
            return;
        }
        // Validar existencia de aplicación
        try {
            const checkRes = await fetch(
                `${url_fetch}/jobs/${selectedJob.JobId}/applications/check?user_id=${user.id}`
            );
            const { exists } = await checkRes.json();
            if (exists) {
                alert("Ya has aplicado a este trabajo.");
                return;
            }
        } catch (err) {
            alert("Error al validar postulación: " + err.message);
            return;
        }

        // Subir CV
        const formDataToUpload = new FormData();
        formDataToUpload.append("file", cvFile);
        let cvId;
        try {
            const uploadRes = await fetch(
                `${url_fetch}/users/${user.id}/cv`,
                { method: 'POST', body: formDataToUpload }
            );
            const uploadData = await uploadRes.json();
            cvId = uploadData.CVId;
        } catch (err) {
            alert("Error al subir el CV: " + err.message);
            return;
        }

        // Aplicar
        try {
            const applyRes = await fetch(
                `${url_fetch}/jobs/${selectedJob.JobId}/applications`,
                {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ UserId: user.id, CVId: cvId })
                }
            );
            if (!applyRes.ok) {
                const errData = await applyRes.json();
                throw new Error(errData.detail || 'Error al aplicar');
            }
            alert(`¡Aplicación para ${selectedJob.JobName} enviada con éxito!`);
            closeModal();
        } catch (err) {
            alert("Error al aplicar a la oferta: " + err.message);
        }
    };

    return (
        <DashboardLayout>
            <div className="mb-6">
                <h1 className="text-2xl font-bold">Ofertas de trabajo</h1>
                <p className="text-gray-600">Explora y aplica a las ofertas disponibles.</p>
            </div>
            {/* Filtros */}
            <div className="flex flex-wrap gap-4 mb-6">
                <input
                    type="text"
                    placeholder="Buscar por nombre"
                    className="border px-3 py-2 rounded-md"
                    value={busqueda}
                    onChange={e => setBusqueda(e.target.value)}
                />
                <select
                    className="border px-3 py-2 rounded-md"
                    value={area}
                    onChange={e => setArea(e.target.value)}
                >
                    <option value="todas">Todas las áreas</option>
                    {[...new Set(jobOffers.map(o => o.AreaName))].map(a => (
                        <option key={a} value={a}>{a}</option>
                    ))}
                </select>
                {/* NUEVO: FILTRO POR FECHA */}
                <select
                    className="border px-3 py-2 rounded-md"
                    value={fecha}
                    onChange={e => setFecha(e.target.value)}
                >
                    <option value="todas">Todas las fechas</option>
                    <option value="hoy">Publicadas hoy</option>
                    <option value="ultimos7">Últimos 7 días</option>
                    <option value="ultimoMes">Último mes</option>
                    <option value="ultimoAño">Último año</option>
                </select>
                {/* NUEVO: FILTRO POR UBICACIÓN */}
                <select
                    className="border px-3 py-2 rounded-md"
                    value={ubicacion}
                    onChange={e => setUbicacion(e.target.value)}
                >
                    <option value="todas">Todas las ubicaciones</option>
                    {[...new Set(jobOffers.map(o => o.Location))].map(u => (
                        <option key={u} value={u}>{u}</option>
                    ))}
                </select>
                {/* NUEVO: FILTRO POR JORNADA */}
                <select
                    className="border px-3 py-2 rounded-md"
                    value={jornada}
                    onChange={e => setJornada(e.target.value)}
                >
                    <option value="todas">Todas las jornadas</option>
                    <option value="full time">Tiempo completo</option>
                    <option value="half-time">Medio tiempo</option>
                </select>
                {/* NUEVO: FILTRO POR MODALIDAD */}
                <select
                    className="border px-3 py-2 rounded-md"
                    value={modalidad}
                    onChange={e => setModalidad(e.target.value)}
                >
                    <option value="todas">Todas las modalidades</option>
                    <option value="in person">Presencial</option>
                    <option value="remote">Remoto</option>
                    <option value="hybrid">Híbrido</option>
                </select>
            </div>
            {/* Lista de ofertas */}
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {ofertasOrdenadas.map(oferta => (
                    <div key={oferta.JobId} className="relative border rounded-lg p-4 shadow-sm bg-white">
                        {oferta.IsUrgent === 'Yes' && (
                            <span className="absolute top-2 right-2 bg-red-500 text-white text-xs font-bold px-2 py-1 rounded">
                                URGENTE
                            </span>
                        )}
                        <h2 className="text-lg font-semibold">{oferta.JobName}</h2>
                        <p className="text-gray-600 mb-1">Empresa: {oferta.CompanyName}</p>
                        <p className="text-gray-500 text-sm mb-1">Área: {oferta.AreaName}</p>
                        <p className="text-gray-500 text-sm mb-2">Ubicación: {oferta.Location}</p>
                        <p className="text-gray-700 text-sm mb-4">Salario: Q{oferta.Salary}</p>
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
                <div className="fixed inset-0 flex items-center justify-center p-4">
                    <Dialog.Panel className="w-full max-w-lg bg-white p-6 rounded shadow-xl">
                        {selectedJob && (
                            <>
                                <Dialog.Title className="text-2xl font-bold mb-4">{selectedJob.JobName}</Dialog.Title>
                                <p className="text-gray-700 mb-2"><strong>Empresa:</strong> {selectedJob.CompanyName}</p>
                                <p className="text-gray-700 mb-2"><strong>Área:</strong> {selectedJob.AreaName}</p>
                                <p className="text-gray-700 mb-2"><strong>Ubicación:</strong> {selectedJob.Location}</p>
                                <p className="text-gray-700 mb-2"><strong>Salario:</strong> Q{selectedJob.Salary}</p>
                                <p className="text-gray-700 mb-2"><strong>Tipo de Contrato:</strong> {selectedJob.TypeOfContract === 'indefinite' ? 'Indefinido' : 'Temporal'}</p>
                                <p className="text-gray-700 mb-2"><strong>Jornada:</strong> {selectedJob.WorkDay === 'full time' ? 'Tiempo completo' : 'Medio tiempo'}</p>
                                <p className="text-gray-700 mb-2"><strong>Modalidad:</strong> {selectedJob.Mode === 'remote' ? 'Remoto' : selectedJob.Mode === 'hybrid' ? 'Híbrido' : 'Presencial'}</p>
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
                                        accept="application/pdf"
                                        onChange={handleFileChange}
                                        className="block w-full text-sm text-gray-900 border border-gray-300 rounded-lg cursor-pointer bg-gray-50 focus:outline-none"
                                    />
                                    {cvFile && <p className="text-sm text-gray-500 mt-1">Archivo seleccionado: {cvFile.name}</p>}
                                </div>

                                <div className="mt-6 flex justify-end gap-3">
                                    <button
                                        className="px-4 py-2 bg-gray-200 text-gray-800 rounded hover:bg-gray-300"
                                        onClick={closeModal}
                                    >Cerrar</button>
                                    <button
                                        className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
                                        onClick={handleApply}
                                        disabled={!cvFile}
                                    >Aplicar</button>
                                    <button
                                        className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700"
                                        onClick={handleDownload}
                                        disabled={!selectedJob}
                                    >Descargar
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
