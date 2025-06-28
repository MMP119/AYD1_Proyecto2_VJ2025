import { useEffect, useState, useMemo } from "react";
import { Dialog } from "@headlessui/react";
import DashboardLayout from "../../components/DashboardLayout";
import url_fetch from '../../enviroment';
import { useAuth } from "../../context/AuthContext";

export default function UserCompanies() {
  const { user } = useAuth();
  const [companies, setCompanies] = useState([]);
  const [busqueda, setBusqueda] = useState("");

  // Rating modal state
  const [ratingModal, setRatingModal] = useState(null);
  const [ratingValue, setRatingValue] = useState(0);
  const [comment, setComment] = useState("");
  const [ratingError, setRatingError] = useState("");
  const [ratingSuccess, setRatingSuccess] = useState("");
  const [submittingRating, setSubmittingRating] = useState(false);

  // Report modal state
  const [reportModal, setReportModal] = useState(null);
  const [reportCategory, setReportCategory] = useState("");
  const [reportReason, setReportReason] = useState("");
  const [reportError, setReportError] = useState("");
  const [reportSuccess, setReportSuccess] = useState("");
  const [submittingReport, setSubmittingReport] = useState(false);

  // CV apply modal state (omitted brevity)
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedJob, setSelectedJob] = useState(null);
  const [cvFile, setCvFile] = useState(null);

  // Load companies with jobs, rating and report status
  useEffect(() => {
    async function loadCompanies() {
      try {
        const res = await fetch(`${url_fetch}/user/companies/with-jobs`);
        const data = await res.json();
        const compsStatus = await Promise.all(
          data.map(async (comp) => {
            // check rated
            let rated = false;
            try {
              const chkR = await fetch(
                `${url_fetch}/users/${user.id}/companies/${comp.CompanyId}/rating/check`
              );
              if (chkR.ok) {
                const json = await chkR.json();
                rated = json.exists;
              }
            } catch {}
            // check reported
            let reported = false;
            try {
              const chkRep = await fetch(
                `${url_fetch}/users/${user.id}/companies/${comp.CompanyId}/report/check`
              );
              if (chkRep.ok) {
                const json = await chkRep.json();
                reported = json.exists;
              }
            } catch {}
            return { ...comp, Rated: rated, Reported: reported };
          })
        );
        setCompanies(compsStatus);
      } catch {
        setCompanies([]);
      }
    }
    if (user) loadCompanies();
  }, [user]);

  const empresasFiltradas = useMemo(
    () =>
      companies.filter((c) =>
        c.CompanyName?.toLowerCase().includes(busqueda.toLowerCase())
      ),
    [companies, busqueda]
  );

  // Rating handlers
  const openRating = (comp) => {
    setRatingModal(comp);
    setRatingValue(0);
    setComment("");
    setRatingError("");
    setRatingSuccess("");
  };
  const closeRating = () => setRatingModal(null);
  const handleRatingSubmit = async () => {
    if (!ratingValue || !comment) {
      setRatingError("Debes seleccionar una calificación y escribir un comentario.");
      return;
    }
    setSubmittingRating(true);
    try {
      const res = await fetch(
        `${url_fetch}/users/${user.id}/companies/${ratingModal.CompanyId}/rating`,
        { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ rating: ratingValue, comment }) }
      );
      const payload = await res.json();
      if (!res.ok) {
        setRatingError(payload.detail || payload.message || "Error al enviar la calificación.");
      } else {
        setCompanies((comps) => comps.map(c => c.CompanyId===ratingModal.CompanyId ? {...c, Rated:true} : c));
        setRatingSuccess("Calificación enviada.");
        setTimeout(closeRating,1500);
      }
    } catch (e) {
      setRatingError(e.message);
    } finally { setSubmittingRating(false); }
  };

  // Report handlers
  const openReport = (comp) => {
    setReportModal(comp);
    setReportCategory("");
    setReportReason("");
    setReportError("");
    setReportSuccess("");
  };
  const closeReport = () => setReportModal(null);
  const handleReportSubmit = async () => {
    if (!reportCategory || !reportReason) {
      setReportError("Debes indicar categoría y motivo.");
      return;
    }
    setSubmittingReport(true);
    try {
      const res = await fetch(
        `${url_fetch}/users/${user.id}/companies/${reportModal.CompanyId}/report`,
        { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({category:reportCategory,reason:reportReason}) }
      );
      const payload = await res.json();
      if (!res.ok) {
        setReportError(payload.detail || payload.message || "Error al enviar el reporte.");
      } else {
        setCompanies((comps) => comps.map(c => c.CompanyId===reportModal.CompanyId ? {...c, Reported:true} : c));
        setReportSuccess("Reporte enviado.");
        setTimeout(closeReport,1500);
      }
    } catch(e) { setReportError(e.message); }
    finally { setSubmittingReport(false); }
  };


  // Handlers for apply CV modal
  const openModal = (job) => {
    setSelectedJob(job);
    setCvFile(null);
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
    // check exists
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
    const formData = new FormData();
    formData.append("file", cvFile);
    let cvId;
    try {
      const uploadRes = await fetch(
        `${url_fetch}/users/${user.id}/cv`,
        { method: 'POST', body: formData }
      );
      const uploadData = await uploadRes.json();
      cvId = uploadData.CVId;
    } catch (err) {
      alert("Error al subir el CV: " + err.message);
      return;
    }
    try {
      const applyRes = await fetch(
        `${url_fetch}/jobs/${selectedJob.JobId}/applications`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ UserId: user.id, CVId: cvId }),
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
        <input type="text" placeholder="Buscar empresa"
          className="border px-3 py-2 rounded-md w-full max-w-md"
          value={busqueda} onChange={e=>setBusqueda(e.target.value)} />
      </div>
      <div className="space-y-8">
        {empresasFiltradas.map(empresa=>(
          <div key={empresa.CompanyId} className="relative border rounded-lg p-4 bg-white shadow">
           
            {/* Rating & Report buttons */}
            <div className="absolute top-2 right-2 flex flex-col items-end space-y-1">
              {empresa.Rated ? (
                <span className="px-3 py-1 bg-gray-300 text-gray-600 rounded text-sm">Calificada</span>
              ) : (
                <button onClick={()=>openRating(empresa)}
                  className="px-3 py-1 bg-green-500 text-white rounded hover:bg-green-600 text-sm">Calificar</button>
              )}
              {empresa.Reported ? (
                <span className="px-3 py-1 bg-gray-300 text-gray-600 rounded text-sm">Reportada</span>
              ) : (
                <button onClick={()=>openReport(empresa)}
                  className="px-3 py-1 bg-red-500 text-white rounded hover:bg-red-600 text-sm">Reportar</button>
              )}
            </div>
            <h2 className="text-xl font-semibold mb-1">
              {empresa.CompanyName}
            </h2>
            <p className="text-gray-600 mb-2">{empresa.LineOfBusiness}</p>
            <p className="text-gray-500 text-sm mb-2">
              Dirección: {empresa.Address}
            </p>
            <p className="text-gray-500 text-sm mb-2">
              Teléfono: {empresa.Phone}
            </p>
            <p className="text-gray-500 text-sm mb-2">
              Email: {empresa.Email}
            </p>
            <h3 className="text-lg font-bold mt-4 mb-2">
              Ofertas activas:
            </h3>
            {empresa.Jobs.length === 0 ? (
              <p className="text-gray-400">No hay ofertas activas.</p>
            ) : (
              <div className="grid md:grid-cols-2 gap-4">
                {empresa.Jobs.map((job) => (
                  <div
                    key={job.JobId}
                    className="border rounded p-3 bg-gray-50"
                  >
                    <h4 className="font-semibold">{job.JobName}</h4>
                    <p className="text-sm text-gray-600 mb-1">
                      Ubicación: {job.Location}
                    </p>
                    <p className="text-sm text-gray-600 mb-1">
                      Salario: Q{job.Salary}
                    </p>
                    <p className="text-sm text-gray-600 mb-1">
                      Tipo: {job.TypeOfContract === 'indefinite' ? 'Indefinido' : 'Temporal'}
                    </p>
                    <p className="text-sm text-gray-600 mb-1">
                      Jornada: {job.WorkDay === 'full time' ? 'Tiempo completo' : 'Medio tiempo'}
                    </p>
                    <p className="text-sm text-gray-600 mb-2">
                      Modalidad: {job.Mode === 'remote' ? 'Remoto' : job.Mode === 'hybrid' ? 'Híbrido' : 'Presencial'}
                    </p>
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

      {/* Rating Modal */}
      {ratingModal && (
        <Dialog open={true} onClose={closeRating} className="relative z-50">
          <div className="fixed inset-0 bg-black/30" aria-hidden="true" />
          <div className="fixed inset-0 flex items-center justify-center p-4">
            <Dialog.Panel className="w-full max-w-md bg-white p-6 rounded shadow-lg">
              <Dialog.Title className="text-lg font-bold mb-4">
                Calificar Empresa
              </Dialog.Title>
              {ratingError && <p className="text-red-600 mb-2">{ratingError}</p>}
              {ratingSuccess && <p className="text-green-600 mb-2">{ratingSuccess}</p>}
              <div className="mb-4">
                <p className="font-medium mb-1">Calificación:</p>
                <div className="flex space-x-1">
                  {[1,2,3,4,5].map((n) => (
                    <span
                      key={n}
                      onClick={() => setRatingValue(n)}
                      className={`cursor-pointer text-2xl ${
                        n <= ratingValue ? 'text-yellow-400' : 'text-gray-300'
                      }`}
                    >
                      ★
                    </span>
                  ))}
                </div>
              </div>
              <div className="mb-4">
                <label className="font-medium block mb-1">Comentario</label>
                <textarea
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  className="w-full border p-2 rounded"
                />
              </div>
              <div className="flex justify-end space-x-2">
                <button
                  onClick={closeRating}
                  className="px-4 py-2 bg-gray-200 rounded hover:bg-gray-300"
                >Cancelar</button>
                <button
                  onClick={handleRatingSubmit}
                  disabled={submittingRating}
                  className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
                >
                  {submittingRating ? 'Enviando...' : 'Enviar'}
                </button>
              </div>
            </Dialog.Panel>
          </div>
        </Dialog>
      )}

       {/* Report Modal */}
      {reportModal && (
        <Dialog open onClose={closeReport} className="relative z-50">
          <div className="fixed inset-0 bg-black/30" />
          <div className="fixed inset-0 flex items-center justify-center p-4">
            <Dialog.Panel className="w-full max-w-md bg-white p-6 rounded shadow-lg">
              <Dialog.Title className="text-lg font-bold mb-4">Reportar Empresa</Dialog.Title>
              {reportError && <p className="text-red-600 mb-2">{reportError}</p>}
              {reportSuccess && <p className="text-green-600 mb-2">{reportSuccess}</p>}
              <input type="text" placeholder="Categoría" value={reportCategory}
                onChange={e=>setReportCategory(e.target.value)}
                className="w-full border p-2 rounded mb-4" />
              <textarea value={reportReason} onChange={e=>setReportReason(e.target.value)}
                placeholder="Motivo" className="w-full border p-2 rounded mb-4" />
              <div className="flex justify-end space-x-2">
                <button onClick={closeReport} className="px-4 py-2 bg-gray-200 rounded hover:bg-gray-300">Cancelar</button>
                <button onClick={handleReportSubmit} disabled={submittingReport}
                  className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 disabled:opacity-50">
                  {submittingReport?'Enviando...':'Enviar'}</button>
              </div>
            </Dialog.Panel>
          </div>
        </Dialog>
      )}

      {/* Apply CV Modal */}
      <Dialog
        open={isModalOpen}
        onClose={closeModal}
        className="relative z-50"
      >
        <div className="fixed inset-0 bg-black/30" aria-hidden="true" />
        <div className="fixed inset-0 flex items-center justify-center p-4">
          <Dialog.Panel className="w-full max-w-lg bg-white p-6 rounded shadow-xl">
            {selectedJob && (
              <>***REMOVED FOR BREVITY***
              </>
            )}
          </Dialog.Panel>
        </div>
      </Dialog>
    </DashboardLayout>
  );
}
