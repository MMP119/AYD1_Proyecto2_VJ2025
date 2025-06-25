import { useState, useEffect } from "react";
import DashboardLayout from "../../components/DashboardLayout";
import { useAuth } from "../../context/AuthContext";
import url_fetch from '../../enviroment';

export default function CompanyProfile() {
  const { user } = useAuth();
  const [formData, setFormData] = useState({
    CompanyName: "",
    NIT: "",
    Address: "",
    Phone: "",
    LineOfBusiness: "",
    InstallationPhotoPath: ""
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [photoPreview, setPhotoPreview] = useState(null);
  const [photoFile, setPhotoFile] = useState(null);

  // Carga del perfil
  useEffect(() => {
    if (!user) return;
    fetch(`${url_fetch}/companies/${user.id}/profile`)
      .then(res => {
        if (!res.ok) throw new Error("Error al cargar perfil");
        return res.json();
      })
      .then(data => {
        setFormData({
          CompanyName: data.CompanyName || "",
          NIT: data.NIT || "",
          Address: data.Address || "",
          Phone: data.Phone || "",
          LineOfBusiness: data.LineOfBusiness || "",
          InstallationPhotoPath: data.InstallationPhotoPath || ""
        });
        if (data.InstallationPhotoPath) {
          setPhotoPreview(`${url_fetch}/${data.InstallationPhotoPath}`);
        }
      })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, [user]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setPhotoFile(file);
      setPhotoPreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      let response;
      if (photoFile) {
        const data = new FormData();
        data.append('CompanyName', formData.CompanyName);
        data.append('NIT', formData.NIT);
        data.append('Address', formData.Address);
        data.append('Phone', formData.Phone);
        data.append('LineOfBusiness', formData.LineOfBusiness);
        data.append('file', photoFile);
        response = await fetch(
          `${url_fetch}/companies/${user.id}/profile`,
          { method: 'PUT', body: data }
        );
      } else {
        response = await fetch(
          `${url_fetch}/companies/${user.id}/profile`,
          {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(formData)
          }
        );
      }
      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.detail || 'Error al actualizar perfil');
      }
      const result = await response.json();
      setSuccess(result.message || 'Perfil actualizado con éxito.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <p className="text-gray-600">Cargando perfil...</p>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <h1 className="text-2xl font-bold mb-4">Perfil de Empresa</h1>
      {error && <p className="text-red-600 mb-4">{error}</p>}
      {success && <p className="text-green-600 mb-4">{success}</p>}
      <form onSubmit={handleSubmit} className="space-y-4 max-w-lg">
        <div>
          <label className="font-medium">Imagen de Instalaciones</label>
          {photoPreview ? (
            <img src={photoPreview} alt="Instalaciones" className="w-full h-40 object-cover rounded-md mb-2" />
          ) : (
            <div className="w-full h-40 bg-gray-100 flex items-center justify-center rounded-md mb-2 text-gray-400">Sin imagen</div>
          )}
          <input type="file" accept="image/*" onChange={handleFileChange} />
        </div>
        <div className="flex flex-col">
          <label className="font-medium">Empresa</label>
          <input
            type="text"
            name="CompanyName"
            value={formData.CompanyName}
            onChange={handleChange}
            className="p-2 border rounded"
            required
          />
        </div>
        <div className="flex flex-col">
          <label className="font-medium">NIT</label>
          <input
            type="text"
            name="NIT"
            value={formData.NIT}
            onChange={handleChange}
            className="p-2 border rounded"
            required
          />
        </div>
        <div className="flex flex-col">
          <label className="font-medium">Dirección</label>
          <input
            type="text"
            name="Address"
            value={formData.Address}
            onChange={handleChange}
            className="p-2 border rounded"
            required
          />
        </div>
        <div className="flex flex-col">
          <label className="font-medium">Teléfono</label>
          <input
            type="text"
            name="Phone"
            value={formData.Phone}
            onChange={handleChange}
            className="p-2 border rounded"
            required
          />
        </div>
        <div className="flex flex-col">
          <label className="font-medium">Giro o Rubro</label>
          <input
            type="text"
            name="LineOfBusiness"
            value={formData.LineOfBusiness}
            onChange={handleChange}
            className="p-2 border rounded"
            required
          />
        </div>
        <div className="flex flex-col">
          <label className="font-medium">Correo (no editable)</label>
          <input
            type="text"
            value={user?.email || ""}
            readOnly
            className="p-2 border bg-gray-100 rounded"
          />
        </div>
        <button
          type="submit"
          disabled={saving}
          className="mt-4 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
        >
          {saving ? "Guardando..." : "Actualizar Perfil"}
        </button>
      </form>
    </DashboardLayout>
  );
}
