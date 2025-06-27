import { useEffect, useRef, useState } from "react";
import DashboardLayout from "../../components/DashboardLayout";
import url_fetch from '../../enviroment';

function CompanyActionsMenu({ company, onDeactivate, onShowRating, onEdit, disabled }) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  return (
    <div className="relative" ref={menuRef}>
      <button
        onClick={() => setOpen(o => !o)}
        className="px-2 py-1 rounded bg-gray-200 hover:bg-gray-300"
        type="button"
      >
        ⋮
      </button>
      {open && (
        <div className="absolute right-0 mt-1 w-36 bg-white border rounded shadow z-10">
          <button
            className="block w-full text-left px-4 py-2 hover:bg-blue-100"
            onClick={() => { setOpen(false); onShowRating(company); }}
            disabled={disabled}
          >
            Ver rating
          </button>
          <button
            className="block w-full text-left px-4 py-2 hover:bg-blue-200 text-blue-700"
            onClick={() => { setOpen(false); onEdit(company); }}
            disabled={disabled}
          >
            Editar
          </button>
          <button
            className="block w-full text-left px-4 py-2 hover:bg-red-100 text-red-700"
            onClick={() => { setOpen(false); onDeactivate(company.CompanyId); }}
            disabled={disabled}
          >
            Dar de baja
          </button>
        </div>
      )}
    </div>
  );
}

function CompanyRatingModal({ open, onClose, ratingData, loading, error }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
      <div className="bg-white p-6 rounded shadow-lg w-full max-w-lg">
        <h2 className="text-xl font-bold mb-4">Rating de la Empresa</h2>
        {loading ? (
          <p>Cargando rating...</p>
        ) : error ? (
          <p className="text-red-600">{error}</p>
        ) : ratingData ? (
          <>
            <p>
              <b>Promedio:</b> {ratingData.AverageRating?.toFixed(2) ?? "0.00"}{" "}
              <StarRating value={ratingData.AverageRating ?? 0} />
            </p>
            <p><b>Cantidad de valoraciones:</b> {ratingData.RatingsCount}</p>
            <div className="mt-4">
              <b>Comentarios:</b>
              {ratingData.Comments && ratingData.Comments.length > 0 ? (
                <ul className="list-disc ml-6 mt-2">
                  {ratingData.Comments.map((c, i) => (
                    <li key={i}>{c}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-gray-500">Sin comentarios.</p>
              )}
            </div>
          </>
        ) : null}
        <div className="flex justify-end mt-6">
          <button onClick={onClose} className="px-3 py-1 rounded bg-gray-300 hover:bg-gray-400">Cerrar</button>
        </div>
      </div>
    </div>
  );
}

function StarRating({ value, max = 5 }) {
  const stars = [];
  for (let i = 1; i <= max; i++) {
    if (value >= i) {
      stars.push(<span key={i} className="text-yellow-400">&#9733;</span>); // estrella llena
    } else if (value >= i - 0.5) {
      stars.push(<span key={i} className="text-yellow-400">&#189;</span>); // media estrella (puedes usar un ícono mejor si tienes)
    } else {
      stars.push(<span key={i} className="text-gray-300">&#9733;</span>); // estrella vacía
    }
  }
  return <span>{stars}</span>;
}

function CompanyEditModal({ open, onClose, company, onSave, loading }) {
  const [form, setForm] = useState(company || {});

  useEffect(() => {
    setForm(company || {});
  }, [company]);

  if (!open || !company) return null;

  const handleChange = e => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = e => {
    e.preventDefault();
    onSave(form);
  };

  // Construir la URL de la foto si existe
  const photoUrl = form.InstallationPhotoPath
    ? `${url_fetch}/${form.InstallationPhotoPath}`
    : null;

  // Formatear fecha de registro
  const fechaRegistro = form.RegistrationDate
    ? new Date(form.RegistrationDate).toLocaleString()
    : "No disponible";

  return (
    <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
      <div className="bg-white p-6 rounded shadow-lg w-full max-w-lg">
        <h2 className="text-xl font-bold mb-4">Editar Empresa</h2>
        {photoUrl && (
          <div className="flex flex-col items-center mb-4">
            <img
              src={photoUrl}
              alt="Foto de instalaciones"
              className="w-40 h-40 object-cover rounded border mb-2"
            />
            <span className="text-sm text-gray-600">Foto de instalaciones</span>
          </div>
        )}
        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-sm font-semibold">Nombre de la empresa</label>
            <input name="CompanyName" value={form.CompanyName || ""} onChange={handleChange} className="w-full border p-2 rounded" placeholder="Nombre" />
          </div>
          <div>
            <label className="block text-sm font-semibold">NIT</label>
            <input name="NIT" value={form.NIT || ""} onChange={handleChange} className="w-full border p-2 rounded" placeholder="NIT" />
          </div>
          <div>
            <label className="block text-sm font-semibold">Dirección</label>
            <input name="Address" value={form.Address || ""} onChange={handleChange} className="w-full border p-2 rounded" placeholder="Dirección" />
          </div>
          <div>
            <label className="block text-sm font-semibold">Teléfono</label>
            <input name="Phone" value={form.Phone || ""} onChange={handleChange} className="w-full border p-2 rounded" placeholder="Teléfono" />
          </div>
          <div>
            <label className="block text-sm font-semibold">Giro</label>
            <input name="LineOfBusiness" value={form.LineOfBusiness || ""} onChange={handleChange} className="w-full border p-2 rounded" placeholder="Giro" />
          </div>
          <div>
            <label className="block text-sm font-semibold">Correo</label>
            <input readOnly name="Email" value={form.Email || ""} className="w-full border p-2 rounded bg-gray-100" placeholder="Correo" />
          </div>
          <div>
            <label className="block text-sm font-semibold">Fecha de registro</label>
            <input readOnly value={fechaRegistro} className="w-full border p-2 rounded bg-gray-100" />
          </div>
          {/* Agrega más campos si lo necesitas */}
          <div className="flex justify-end gap-2 mt-4">
            <button type="button" onClick={onClose} className="px-3 py-1 rounded bg-gray-300 hover:bg-gray-400">Cancelar</button>
            <button type="submit" disabled={loading} className="px-3 py-1 rounded bg-blue-600 text-white hover:bg-blue-700">
              {loading ? "Guardando..." : "Guardar"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function ApprovedCompanies() {
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);
  const [error, setError] = useState("");
  const [ratingModalOpen, setRatingModalOpen] = useState(false);
  const [ratingLoading, setRatingLoading] = useState(false);
  const [ratingError, setRatingError] = useState("");
  const [ratingData, setRatingData] = useState(null);

  // Para edición
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editCompany, setEditCompany] = useState(null);
  const [editLoading, setEditLoading] = useState(false);

  useEffect(() => {
    async function fetchApproved() {
      try {
        const res = await fetch(`${url_fetch}/companies/approved`);
        const data = await res.json();
        setCompanies(data);
      } catch (e) {
        setError("No se pudieron cargar las empresas aprobadas.");
      } finally {
        setLoading(false);
      }
    }
    fetchApproved();
  }, []);

  const handleDeactivate = async (companyId) => {
    setError("");
    if (!confirm("¿Seguro que deseas desactivar esta empresa?")) return;
    setProcessingId(companyId);
    try {
      const res = await fetch(
        `${url_fetch}/companies/${companyId}`,
        { method: "DELETE" }
      );
      if (res.ok) {
        setCompanies(prev => prev.filter(c => c.CompanyId !== companyId));
      } else {
        const data = await res.json();
        setError(data.detail || data.message || "Error al desactivar la empresa.");
      }
    } catch {
      setError("Error de red. Intenta nuevamente.");
    } finally {
      setProcessingId(null);
    }
  };

  const handleShowRating = async (company) => {
    setRatingModalOpen(true);
    setRatingLoading(true);
    setRatingError("");
    setRatingData(null);
    try {
      const res = await fetch(`${url_fetch}/companies/${company.CompanyId}/ratings`);
      if (res.ok) {
        const data = await res.json();
        setRatingData(data);
      } else {
        const data = await res.json();
        setRatingError(data.detail || "No se pudo obtener el rating.");
      }
    } catch {
      setRatingError("Error de red al obtener el rating.");
    } finally {
      setRatingLoading(false);
    }
  };

  const handleEdit = (company) => {
    setEditCompany(company);
    setEditModalOpen(true);
  };

  const handleSaveEdit = async (updatedData) => {
    setEditLoading(true);
    try {
      const formData = new FormData();
      for (const key in updatedData) {
        formData.append(key, updatedData[key]);
      }
      const res = await fetch(`${url_fetch}/companies/${updatedData.CompanyId}`, {
        method: "PUT",
        body: formData,
      });
      if (res.ok) {
        const updated = await res.json();
        setCompanies(prev => prev.map(c => c.CompanyId === updated.CompanyId ? updated : c));
        setEditModalOpen(false);
      } else {
        alert("Error al guardar los cambios.");
      }
    } catch {
      alert("Error de red al guardar los cambios.");
    } finally {
      setEditLoading(false);
    }
  };

  return (
    <DashboardLayout>
      <h1 className="text-2xl font-bold mb-4">Empresas Aprobadas</h1>

      {loading ? (
        <p>Cargando empresas aprobadas...</p>
      ) : error ? (
        <p className="text-red-600 mb-4">{error}</p>
      ) : companies.length === 0 ? (
        <p>No hay empresas activas en la plataforma.</p>
      ) : (
        <table className="w-full text-left border">
          <thead className="bg-gray-200">
            <tr>
              <th className="p-2">Nombre</th>
              <th className="p-2">NIT</th>
              <th className="p-2">Dirección</th>
              <th className="p-2">Teléfono</th>
              <th className="p-2">Giro</th>
              <th className="p-2">Correo</th>
              <th className="p-2">Acción</th>
            </tr>
          </thead>
          <tbody>
            {companies.map(company => (
              <tr key={company.CompanyId} className="border-t">
                <td className="p-2">{company.CompanyName}</td>
                <td className="p-2">{company.NIT}</td>
                <td className="p-2">{company.Address}</td>
                <td className="p-2">{company.Phone}</td>
                <td className="p-2">{company.LineOfBusiness}</td>
                <td className="p-2">{company.Email}</td>
                <td className="p-2">
                  <CompanyActionsMenu
                    company={company}
                    onDeactivate={handleDeactivate}
                    onShowRating={handleShowRating}
                    onEdit={handleEdit}
                    disabled={processingId === company.CompanyId}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <CompanyRatingModal
        open={ratingModalOpen}
        onClose={() => setRatingModalOpen(false)}
        ratingData={ratingData}
        loading={ratingLoading}
        error={ratingError}
      />
      <CompanyEditModal
        open={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        company={editCompany}
        onSave={handleSaveEdit}
        loading={editLoading}
      />
    </DashboardLayout>
  );
}
