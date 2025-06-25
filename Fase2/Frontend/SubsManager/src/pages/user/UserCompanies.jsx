import { useEffect, useState, useMemo } from "react";
import { Dialog } from "@headlessui/react";
import DashboardLayout from "../../components/DashboardLayout";
import url_fetch from '../../enviroment';
import { useAuth } from "../../context/AuthContext";

export default function UserCompanies() {
    const { user } = useAuth();
    const [companies, setCompanies] = useState([]);
    const [busqueda, setBusqueda] = useState("");
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedJob, setSelectedJob] = useState(null);
    const [cvFile, setCvFile] = useState(null);

    useEffect(() => {
        fetch(`${url_fetch}/user/companies/with-jobs`)
            .then(res => res.json())
            .then(data => setCompanies(data))
            .catch(() => setCompanies([]));
    }, []);

    // Solo filtro por nombre de empresa
    const empresasFiltradas = useMemo(() => {
        return companies.filter(c =>
            c.CompanyName?.toLowerCase().includes(busqueda.toLowerCase())
        );
    }, [companies, busqueda]);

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
                <h1 className="text-2xl font-bold">Empresas y sus ofertas</h1>
                <p className="text-gray-600">Busca una empresa y aplica a sus ofertas de trabajo.</p>
            </div>
            <div className="mb-6">
                <input
                    type="text"
                    placeholder="Buscar empresa"
                    className="border px-3 py-2 rounded-md w-full max-w-md"
                    value={busqueda}
                    onChange={e => setBusqueda(e.target.value)}
                />
            </div>
            <div className="space-y-8">
                {empresasFiltradas.map(empresa => (
                    <div key={empresa.CompanyId} className="border rounded-lg p-4 bg-white shadow">
                        <h2 className="text-xl font-semibold mb-1">{empresa.CompanyName}</h2>
                        <p className="text-gray-600 mb-2">{empresa.LineOfBusiness}</p>
                        <p className="text-gray-500 text-sm mb-2">Dirección: {empresa.Address}</p>
                        <p className="text-gray-500 text-sm mb-2">Teléfono: {empresa.Phone}</p>
                        <p className="text-gray-500 text-sm mb-2">Email: {empresa.Email}</p>
                        <h3 className="text-lg font-bold mt-4 mb-2">Ofertas activas:</h3>
                        {empresa.Jobs.length === 0 ? (
                            <p className="text-gray-400">No hay ofertas activas.</p>
                        ) : (
                            <div className="grid md:grid-cols-2 gap-4">
                                {empresa.Jobs.map(job => (
                                    <div key={job.JobId} className="border rounded p-3 bg-gray-50">
                                        <h4 className="font-semibold">{job.JobName}</h4>
                                        <p className="text-sm text-gray-600 mb-1">Ubicación: {job.Location}</p>
                                        <p className="text-sm text-gray-600 mb-1">Salario: Q{job.Salary}</p>
                                        <p className="text-sm text-gray-600 mb-1">Tipo: {job.TypeOfContract === 'indefinite' ? 'Indefinido' : 'Temporal'}</p>
                                        <p className="text-sm text-gray-600 mb-1">Jornada: {job.WorkDay === 'full time' ? 'Tiempo completo' : 'Medio tiempo'}</p>
                                        <p className="text-sm text-gray-600 mb-2">Modalidad: {job.Mode === 'remote' ? 'Remoto' : job.Mode === 'hybrid' ? 'Híbrido' : 'Presencial'}</p>
                                        <button
                                            className="px-3 py-1 bg-blue-600 text-white rounded hover:bg-blue-700"
                                            onClick={() => openModal(job)}
                                        >
                                            Aplicar
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                ))}
            </div>
            {/* Modal de Aplicación */}
            <Dialog open={isModalOpen} onClose={closeModal} className="relative z-50">
                <div className="fixed inset-0 bg-black/30" aria-hidden="true" />
                <div className="fixed inset-0 flex items-center justify-center p-4">
                    <Dialog.Panel className="w-full max-w-lg bg-white p-6 rounded shadow-xl">
                        {selectedJob && (
                            <>
                                <Dialog.Title className="text-2xl font-bold mb-4">{selectedJob.JobName}</Dialog.Title>
                                <p className="text-gray-700 mb-2"><strong>Ubicación:</strong> {selectedJob.Location}</p>
                                <p className="text-gray-700 mb-2"><strong>Salario:</strong> Q{selectedJob.Salary}</p>
                                <p className="text-gray-700 mb-2"><strong>Tipo de Contrato:</strong> {selectedJob.TypeOfContract === 'indefinite' ? 'Indefinido' : 'Temporal'}</p>
                                <p className="text-gray-700 mb-2"><strong>Jornada:</strong> {selectedJob.WorkDay === 'full time' ? 'Tiempo completo' : 'Medio tiempo'}</p>
                                <p className="text-gray-700 mb-2"><strong>Modalidad:</strong> {selectedJob.Mode === 'remote' ? 'Remoto' : selectedJob.Mode === 'hybrid' ? 'Híbrido' : 'Presencial'}</p>
                                <p className="text-gray-700 mb-4"><strong>Descripción:</strong> {selectedJob.Description}</p>

                                <h3 className="text-lg font-semibold mb-2">Requisitos:</h3>
                                <ul className="list-disc list-inside mb-4 text-gray-700">
                                    <li><strong>Educación Mínima:</strong> {selectedJob.Requirements?.MinimumEducation || 'N/A'}</li>
                                    <li><strong>Años de Experiencia:</strong> {selectedJob.Requirements?.YearsOfExperience || 'N/A'}</li>
                                    <li><strong>Idiomas:</strong> {selectedJob.Requirements?.languages || 'N/A'}</li>
                                    <li><strong>Edad:</strong> {selectedJob.Requirements?.MinimunAge || 'N/A'} - {selectedJob.Requirements?.MaximunAge || 'N/A'} años</li>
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
                                </div>
                            </>
                        )}
                    </Dialog.Panel>
                </div>
            </Dialog>
        </DashboardLayout>
    );
}
