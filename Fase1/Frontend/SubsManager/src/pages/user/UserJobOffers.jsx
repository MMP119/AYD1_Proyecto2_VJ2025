import { useEffect, useState, useMemo } from "react";
import { Dialog } from "@headlessui/react";
import DashboardLayout from "../../components/DashboardLayout";

const jobOffers = [
    {
        "JobId": 101,
        "JobName": "Analista IT",
        "CompanyName": "MiConsultora",
        "Location": "Ciudad de Guatemala",
        "Salary": 5000.00,
        "TypeOfContract": "indefinite",
        "WorkDay": "full time",
        "Mode": "remote",
        "Description": "Responsable de análisis de requisitos y pruebas.",
        "Requirements": {
            "MinimumEducation": "Licenciatura",
            "YearsOfExperience": 2,
            "languages": "Inglés, Español",
            "MinimunAge": 25,
            "MaximunAge": 40
        },
        "PublicationDate": "2025-06-13T12:00:00Z"
    },
    {
        "JobId": 102,
        "JobName": "Desarrollador Web",
        "CompanyName": "Tech Solutions",
        "Location": "Antigua Guatemala",
        "Salary": 7500.00,
        "TypeOfContract": "indefinite",
        "WorkDay": "full time",
        "Mode": "hybrid",
        "Description": "Desarrollo y mantenimiento de aplicaciones web.",
        "Requirements": {
            "MinimumEducation": "Ingeniería en Sistemas",
            "YearsOfExperience": 3,
            "languages": "Inglés (avanzado), Español",
            "MinimunAge": 22,
            "MaximunAge": 35
        },
        "PublicationDate": "2025-06-10T09:00:00Z"
    },
    {
        "JobId": 103,
        "JobName": "Diseñador Gráfico",
        "CompanyName": "Creative Minds",
        "Location": "Quetzaltenango",
        "Salary": 4000.00,
        "TypeOfContract": "fixed-term",
        "WorkDay": "part time",
        "Mode": "on-site",
        "Description": "Creación de material visual para campañas de marketing.",
        "Requirements": {
            "MinimumEducation": "Diseño Gráfico",
            "YearsOfExperience": 1,
            "languages": "Español",
            "MinimunAge": 20,
            "MaximunAge": 30
        },
        "PublicationDate": "2025-06-12T14:30:00Z"
    }
];

export default function UserJobOffers() {
    const [busqueda, setBusqueda] = useState("");
    const [ciudad, setCiudad] = useState("todas");
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedJob, setSelectedJob] = useState(null);
    const [cvFile, setCvFile] = useState(null);

    const ofertasFiltradas = useMemo(() => {
        return jobOffers.filter(o =>
            o.JobName.toLowerCase().includes(busqueda.toLowerCase()) &&
            (ciudad === "todas" || o.Location === ciudad)
        );
    }, [busqueda, ciudad]);

    const openModal = (job) => {
        setSelectedJob(job);
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setSelectedJob(null);
        setCvFile(null); // Clear selected file when modal closes
    };

    const handleFileChange = (event) => {
        setCvFile(event.target.files[0]);
    };

    const handleApply = () => {
        if (selectedJob && cvFile) {
            console.log("Aplicando al trabajo:", selectedJob.JobName);
            console.log("CV a subir:", cvFile.name);
            // Aquí iría la lógica para enviar el CV y la aplicación
            // Por ejemplo, una llamada a una API
            alert(`Aplicación para ${selectedJob.JobName} enviada con éxito con el archivo ${cvFile.name}!`);
            closeModal();
        } else {
            alert("Por favor, selecciona un CV para aplicar.");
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
                    value={ciudad}
                    onChange={(e) => setCiudad(e.target.value)}
                >
                    <option value="todas">Todas las ciudades</option>
                    {[...new Set(jobOffers.map(o => o.Location))].map(loc => (
                        <option key={loc} value={loc}>{loc}</option>
                    ))}
                </select>
            </div>

            {/* Lista de ofertas */}
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {ofertasFiltradas.map((oferta, idx) => (
                    <div key={idx} className="border rounded-lg p-4 shadow-sm bg-white">
                        <h2 className="text-lg font-semibold">{oferta.JobName}</h2>
                        <p className="text-gray-600 mb-2">Empresa: {oferta.CompanyName}</p>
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
                {/* Backdrop */}
                <div className="fixed inset-0 bg-black/30" aria-hidden="true" />

                {/* Full-screen container to center the panel */}
                <div className="fixed inset-0 flex w-screen items-center justify-center p-4">
                    {/* Dialog panel */}
                    <Dialog.Panel className="w-full max-w-lg rounded bg-white p-6 shadow-xl">
                        {selectedJob && (
                            <>
                                <Dialog.Title className="text-2xl font-bold mb-4">{selectedJob.JobName}</Dialog.Title>
                                <p className="text-gray-700 mb-2"><strong>Empresa:</strong> {selectedJob.CompanyName}</p>
                                <p className="text-gray-700 mb-2"><strong>Ubicación:</strong> {selectedJob.Location}</p>
                                <p className="text-gray-700 mb-2"><strong>Salario:</strong> Q{selectedJob.Salary}</p>
                                <p className="text-gray-700 mb-2"><strong>Tipo de Contrato:</strong> {selectedJob.TypeOfContract === "indefinite" ? "Indefinido" : "Plazo fijo"}</p>
                                <p className="text-gray-700 mb-2"><strong>Jornada:</strong> {selectedJob.WorkDay === "full time" ? "Tiempo completo" : "Medio tiempo"}</p>
                                <p className="text-gray-700 mb-2"><strong>Modalidad:</strong> {selectedJob.Mode === "remote" ? "Remoto" : selectedJob.Mode === "hybrid" ? "Híbrido" : "Presencial"}</p>
                                <p className="text-gray-700 mb-4"><strong>Descripción:</strong> {selectedJob.Description}</p>

                                <h3 className="text-lg font-semibold mb-2">Requisitos:</h3>
                                <ul className="list-disc list-inside mb-4 text-gray-700">
                                    <li><strong>Educación Mínima:</strong> {selectedJob.Requirements.MinimumEducation}</li>
                                    <li><strong>Años de Experiencia:</strong> {selectedJob.Requirements.YearsOfExperience}</li>
                                    <li><strong>Idiomas:</strong> {selectedJob.Requirements.languages}</li>
                                    <li><strong>Edad:</strong> {selectedJob.Requirements.MinimunAge} - {selectedJob.Requirements.MaximunAge} años</li>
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
                                        disabled={!cvFile} // Disable apply button if no file is selected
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