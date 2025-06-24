import { useState, useEffect, useMemo } from "react";
import { Dialog } from "@headlessui/react";
import DashboardLayout from "../../components/DashboardLayout";
import url_fetch from '../../enviroment';
import { useAuth } from "../../context/AuthContext";

export default function ManageJobs() {
  const { user } = useAuth();
  const [jobs, setJobs] = useState([]);
  const [areas, setAreas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedJob, setSelectedJob] = useState(null);
  const [formData, setFormData] = useState({
    JobName: "",
    Location: "",
    Salary: "",
    TypeOfContract: "",
    WorkDay: "",
    Mode: "",
    Description: "",
    AreaId: "",
    IsUrgent: "No",
    MinimumEducation: "",
    YearsOfExperience: "",
    languages: "",
    MinimunAge: "",
    MaximunAge: ""
  });
  const [saving, setSaving] = useState(false);

  // filtros
  const [filterDateFrom, setFilterDateFrom] = useState("");
  const [filterDateTo, setFilterDateTo] = useState("");
  const [filterWorkDay, setFilterWorkDay] = useState("");
  const [filterMode, setFilterMode] = useState("");

  useEffect(() => {
    if (!user) return;
    Promise.all([
      fetch(`${url_fetch}/companies/${user.id}/jobs`).then(res => res.json()),
      fetch(`${url_fetch}/areas`).then(res => res.json())
    ])
      .then(([jobsData, areasData]) => {
        setJobs(jobsData);
        setAreas(areasData);
      })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, [user]);

  // aplicar filtros
  const filteredJobs = useMemo(() => {
    return jobs.filter(job => {
      const pubDate = new Date(job.PublicationDate);
      if (filterDateFrom && pubDate < new Date(filterDateFrom)) return false;
      if (filterDateTo && pubDate > new Date(filterDateTo)) return false;
      if (filterWorkDay && job.WorkDay !== filterWorkDay) return false;
      if (filterMode && job.Mode !== filterMode) return false;
      return true;
    });
  }, [jobs, filterDateFrom, filterDateTo, filterWorkDay, filterMode]);

  const openEditModal = job => {
    if (job.IsModified === 'Yes') {
      alert('Esta oferta ya ha sido modificada una vez.');
      return;
    }
    setSelectedJob(job);
    setFormData({
      JobName: job.JobName,
      Location: job.Location,
      Salary: job.Salary,
      TypeOfContract: job.TypeOfContract,
      WorkDay: job.WorkDay,
      Mode: job.Mode,
      Description: job.Description,
      AreaId: job.AreaId,
      IsUrgent: job.IsUrgent,
      MinimumEducation: job.MinimumEducation,
      YearsOfExperience: job.YearsOfExperience,
      languages: job.languages,
      MinimunAge: job.MinimunAge,
      MaximunAge: job.MaximunAge
    });
    setSuccess("");
    setError("");
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setSelectedJob(null);
  };

  const handleChange = e => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSave = async () => {
    if (!selectedJob) return;
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const res = await fetch(
        `${url_fetch}/companies/${user.id}/jobs/${selectedJob.JobId}`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formData)
        }
      );
      if (!res.ok) throw new Error((await res.json()).detail || 'Error al actualizar');
      const { message } = await res.json();
      setSuccess(message);
      setJobs(prev => prev.map(j => j.JobId === selectedJob.JobId ? { ...j, ...formData } : j));
      closeModal();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <DashboardLayout><p>Cargando ofertas...</p></DashboardLayout>;

  return (
    <DashboardLayout>
      <h1 className="text-2xl font-bold mb-4">Gestionar Ofertas de Empleo</h1>
      {/* Filtros */}
      <div className="flex flex-wrap gap-4 mb-6">
        <div>
          <label className="block font-medium">Fecha Desde</label>
          <input type="date" value={filterDateFrom} onChange={e => setFilterDateFrom(e.target.value)} className="border p-1 rounded" />
        </div>
        <div>
          <label className="block font-medium">Fecha Hasta</label>
          <input type="date" value={filterDateTo} onChange={e => setFilterDateTo(e.target.value)} className="border p-1 rounded" />
        </div>
        <div>
          <label className="block font-medium">Jornada</label>
          <select value={filterWorkDay} onChange={e => setFilterWorkDay(e.target.value)} className="border p-1 rounded">
            <option value="">Todas</option>
            <option value="full time">Tiempo Completo</option>
            <option value="half-time">Medio Tiempo</option>
          </select>
        </div>
        <div>
          <label className="block font-medium">Modalidad</label>
          <select value={filterMode} onChange={e => setFilterMode(e.target.value)} className="border p-1 rounded">
            <option value="">Todas</option>
            <option value="in person">Presencial</option>
            <option value="remote">Remoto</option>
            <option value="hybrid">Híbrido</option>
          </select>
        </div>
      </div>
      {/* Lista */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredJobs.map(job => (
          <div key={job.JobId} className="relative border rounded-lg p-4 shadow bg-white">
            {job.IsUrgent === 'Yes' && <span className="absolute top-2 right-2 bg-red-500 text-white text-xs px-2 py-1 rounded">URGENTE</span>}
            <h2 className="text-lg font-semibold mb-2">{job.JobName}</h2>
            <p><strong>Área:</strong> {job.AreaName}</p>
            <p><strong>Ubicación:</strong> {job.Location}</p>
            <p><strong>Salario:</strong> Q{job.Salary}</p>
            <p><strong>Contrato:</strong> {job.TypeOfContract}</p>
            <p><strong>Jornada:</strong> {job.WorkDay}</p>
            <p><strong>Modalidad:</strong> {job.Mode}</p>
            <p><strong>Descripción:</strong> {job.Description}</p>
            <p><strong>Publicado:</strong> {new Date(job.PublicationDate).toLocaleString()}</p>
            <p><strong>Estado:</strong> {job.State}</p>
            <div className="mt-2">
              <p className="font-semibold">Requisitos:</p>
              <ul className="list-disc list-inside text-sm">
                <li>Educación mínima: {job.MinimumEducation}</li>
                <li>Años de experiencia: {job.YearsOfExperience}</li>
                <li>Idiomas: {job.languages}</li>
                <li>Edad: {job.MinimunAge} - {job.MaximunAge}</li>
              </ul>
            </div>
            <button className="mt-4 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700" onClick={() => openEditModal(job)}>Modificar</button>
          </div>
        ))}
      </div>

      {/* Modal ajustado para no hacer zoom */}
      <Dialog open={isModalOpen} onClose={closeModal} className="relative z-50">
        <div className="fixed inset-0 bg-black/30" />
        <div className="fixed inset-0 flex items-center justify-center p-4">
          <Dialog.Panel className="w-full max-w-lg bg-white p-6 rounded shadow-xl overflow-y-auto max-h-[90vh]">
            <Dialog.Title className="text-xl font-bold mb-4">Modificar Oferta</Dialog.Title>
            <div className="space-y-4">
              {[
                { label: 'Nombre del Puesto', name: 'JobName', type: 'text' },
                { label: 'Ubicación', name: 'Location', type: 'text' },
                { label: 'Salario', name: 'Salary', type: 'number' },
              ].map(field => (
                <div key={field.name} className="flex flex-col">
                  <label className="font-medium">{field.label}</label>
                  <input type={field.type} name={field.name} value={formData[field.name]} onChange={handleChange} className="p-2 border rounded" />
                </div>
              ))}

              <div className="flex flex-col">
                <label className="font-medium">Tipo de Contrato</label>
                <select name="TypeOfContract" value={formData.TypeOfContract} onChange={handleChange} className="p-2 border rounded">
                  <option value="indefinite">Indefinido</option>
                  <option value="temporary">Temporal</option>
                </select>
              </div>

              <div className="flex flex-col">
                <label className="font-medium">Jornada Laboral</label>
                <select name="WorkDay" value={formData.WorkDay} onChange={handleChange} className="p-2 border rounded">
                  <option value="full time">Tiempo Completo</option>
                  <option value="half-time">Medio Tiempo</option>
                </select>
              </div>

              <div className="flex flex-col">
                <label className="font-medium">Modalidad</label>
                <select name="Mode" value={formData.Mode} onChange={handleChange} className="p-2 border rounded">
                  <option value="in person">Presencial</option>
                  <option value="remote">Remoto</option>
                  <option value="hybrid">Híbrido</option>
                </select>
              </div>

              <div className="flex flex-col">
                <label className="font-medium">Descripción</label>
                <textarea name="Description" value={formData.Description} onChange={handleChange} className="p-2 border rounded" />
              </div>

              <div className="flex flex-col">
                <label className="font-medium">Área</label>
                <select name="AreaId" value={formData.AreaId} onChange={handleChange} className="p-2 border rounded">
                  {areas.map(a => <option key={a.AreaId} value={a.AreaId}>{a.AreaName}</option>)}
                </select>
              </div>

              {[ { label: 'Educación Mínima', name: 'MinimumEducation', type: 'text' },
                  { label: 'Años de Experiencia', name: 'YearsOfExperience', type: 'number' },
                  { label: 'Idiomas', name: 'languages', type: 'text' },
                  { label: 'Edad Mínima', name: 'MinimunAge', type: 'number' },
                  { label: 'Edad Máxima', name: 'MaximunAge', type: 'number' }].map(field => (
                <div key={field.name} className="flex flex-col">
                  <label className="font-medium">{field.label}</label>
                  <input type={field.type} name={field.name} value={formData[field.name]} onChange={handleChange} className="p-2 border rounded" />
                </div>
              ))}

              <div className="flex flex-col">
                <label className="font-medium">¿Urgente?</label>
                <select name="IsUrgent" value={formData.IsUrgent} onChange={handleChange} className="p-2 border rounded">
                  <option value="No">No</option>
                  <option value="Yes">Yes</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 mt-4">
                <button className="px-4 py-2 bg-gray-200 rounded hover:bg-gray-300" onClick={closeModal}>Cancelar</button>
                <button className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50" onClick={handleSave} disabled={saving}>{saving ? 'Guardando...' : 'Guardar Cambios'}</button>
              </div>
            </div>
          </Dialog.Panel>
        </div>
      </Dialog>
    </DashboardLayout>
  );
}
