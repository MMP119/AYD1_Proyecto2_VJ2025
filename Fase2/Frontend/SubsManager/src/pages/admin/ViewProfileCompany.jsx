import { useState, useEffect } from "react";
import DashboardLayout from "../../components/DashboardLayout";
import { useAuth } from "../../context/AuthContext";
import url_fetch from '../../enviroment';

export default function CompanyProfileView() {
  const { user } = useAuth();
  const [companyData, setCompanyData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Cargar los datos del perfil de la empresa
  useEffect(() => {
    if (!user) return;
    
    // Obtener los datos del perfil de la empresa
    fetch(`${url_fetch}/companies/${user.id}`)
      .then((res) => {
        if (!res.ok) throw new Error("Error al cargar el perfil de la empresa");
        return res.json();
      })
      .then((data) => {
        setCompanyData(data);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [user]);

  if (loading) {
    return (
      <DashboardLayout>
        <p className="text-gray-600">Cargando perfil de la empresa...</p>
      </DashboardLayout>
    );
  }

  if (error) {
    return (
      <DashboardLayout>
        <p className="text-red-600">{error}</p>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <h1 className="text-2xl font-bold mb-4">Perfil de la Empresa</h1>
      <div className="space-y-4">
        <div className="flex flex-col">
          <label className="font-medium">Nombre de la Empresa</label>
          <p className="p-2 border rounded">{companyData.CompanyName}</p>
        </div>
        <div className="flex flex-col">
          <label className="font-medium">NIT</label>
          <p className="p-2 border rounded">{companyData.NIT}</p>
        </div>
        <div className="flex flex-col">
          <label className="font-medium">Dirección</label>
          <p className="p-2 border rounded">{companyData.Address}</p>
        </div>
        <div className="flex flex-col">
          <label className="font-medium">Teléfono</label>
          <p className="p-2 border rounded">{companyData.Phone}</p>
        </div>
        <div className="flex flex-col">
          <label className="font-medium">Giro o Rubro</label>
          <p className="p-2 border rounded">{companyData.LineOfBusiness}</p>
        </div>
        <div className="flex flex-col">
          <label className="font-medium">Foto de Instalaciones</label>
          {companyData.InstallationPhotoPath ? (
            <img
              src={`${url_fetch}/${companyData.InstallationPhotoPath}`}
              alt="Foto de las instalaciones"
              className="w-full h-auto max-w-full max-h-64 object-cover rounded-md mb-2"
            />
          ) : (
            <div className="w-full h-40 bg-gray-100 flex items-center justify-center rounded-md mb-2 text-gray-400">
              Sin imagen
            </div>
          )}
        </div>
        <div className="flex flex-col">
          <label className="font-medium">¿Correo electrónico verificado?</label>
          <p className="p-2 border rounded">{companyData.IsEmailVerified ? "Sí" : "No"}</p>
        </div>
        <div className="flex flex-col">
          <label className="font-medium">Fecha de Registro</label>
          <p className="p-2 border rounded">{companyData.RegistrationDate}</p>
        </div>
      </div>
    </DashboardLayout>
  );
}
