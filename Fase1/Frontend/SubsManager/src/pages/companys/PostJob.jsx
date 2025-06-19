import { useState, useEffect } from "react";
import DashboardLayout from "../../components/DashboardLayout";
import { useAuth } from "../../context/AuthContext"; // Importamos el hook de autenticación
import url_fetch from '../../enviroment'; // URL base para las solicitudes

export default function PublishJob() {
  const { companyId } = useAuth(); // Accedemos al companyId desde el contexto
  const [formData, setFormData] = useState({
    JobName: "",
    Location: "",
    Salary: "",
    TypeOfContract: "",
    WorkDay: "",
    Mode: "",
    Description: "",
    MinimumEducation: "",
    YearsOfExperience: "",
    languages: "",
    MinimunAge: "",
    MaximunAge: "",
  });
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [loading, setLoading] = useState(false); // Nueva variable de estado para la carga

  // Verificar si el companyId está disponible antes de intentar enviar el formulario
  useEffect(() => {
    if (!companyId) {
      setError("No se pudo obtener el ID de la empresa.");
    }
  }, [companyId]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Verifica el valor de companyId
    console.log("CompanyId:", companyId); // Depura el companyId

    if (!companyId) {
      setError("No se pudo obtener el ID de la empresa.");
      return; // Evita enviar el formulario si el companyId no está disponible
    }

    setLoading(true); // Activar el estado de carga

    try {
      const res = await fetch(`${url_fetch}/companies/${companyId}/jobs`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      });

      if (!res.ok) {
        throw new Error("Error al publicar el puesto de trabajo.");
      }

      const data = await res.json();
      setSuccessMessage(data.message || "Vacante publicada con éxito.");
      setError(""); // Limpiar el error si la solicitud fue exitosa

      // Limpiar el formulario
      setFormData({
        JobName: "",
        Location: "",
        Salary: "",
        TypeOfContract: "",
        WorkDay: "",
        Mode: "",
        Description: "",
        MinimumEducation: "",
        YearsOfExperience: "",
        languages: "",
        MinimunAge: "",
        MaximunAge: "",
      });
    } catch (e) {
      setError(e.message || "Error desconocido.");
    } finally {
      setLoading(false); // Desactivar el estado de carga
    }
  };

  return (
    <DashboardLayout>
      <h1 className="text-2xl font-bold text-green-800 mb-4">Publicar Vacante</h1>
      
      {/* Mensaje de éxito o error */}
      {error && <p className="text-red-600 mb-4">{error}</p>}
      {successMessage && <p className="text-green-600 mb-4">{successMessage}</p>}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex flex-col">
          <label className="font-medium">Nombre del Puesto</label>
          <input
            type="text"
            name="JobName"
            value={formData.JobName}
            onChange={handleChange}
            className="p-2 border border-gray-300 rounded"
            required
          />
        </div>

        <div className="flex flex-col">
          <label className="font-medium">Ubicación Física</label>
          <input
            type="text"
            name="Location"
            value={formData.Location}
            onChange={handleChange}
            className="p-2 border border-gray-300 rounded"
            required
          />
        </div>

        <div className="flex flex-col">
          <label className="font-medium">Sueldo Mensual</label>
          <input
            type="number"
            name="Salary"
            value={formData.Salary}
            onChange={handleChange}
            className="p-2 border border-gray-300 rounded"
            required
          />
        </div>

        <div className="flex flex-col">
          <label className="font-medium">Tipo de Contrato</label>
          <select
            name="TypeOfContract"
            value={formData.TypeOfContract}
            onChange={handleChange}
            className="p-2 border border-gray-300 rounded"
            required
          >
            <option value="">Selecciona un tipo</option>
            <option value="Indefinido">Indefinido</option>
            <option value="Temporal">Temporal</option>
          </select>
        </div>

        <div className="flex flex-col">
          <label className="font-medium">Jornada Laboral</label>
          <select
            name="WorkDay"
            value={formData.WorkDay}
            onChange={handleChange}
            className="p-2 border border-gray-300 rounded"
            required
          >
            <option value="">Selecciona una jornada</option>
            <option value="Tiempo Completo">Tiempo Completo</option>
            <option value="Medio Tiempo">Medio Tiempo</option>
          </select>
        </div>

        <div className="flex flex-col">
          <label className="font-medium">Modalidad de Trabajo</label>
          <select
            name="Mode"
            value={formData.Mode}
            onChange={handleChange}
            className="p-2 border border-gray-300 rounded"
            required
          >
            <option value="">Selecciona una modalidad</option>
            <option value="Presencial">Presencial</option>
            <option value="Remoto">Remoto</option>
            <option value="Híbrido">Híbrido</option>
          </select>
        </div>

        <div className="flex flex-col">
          <label className="font-medium">Descripción del Puesto</label>
          <textarea
            name="Description"
            value={formData.Description}
            onChange={handleChange}
            className="p-2 border border-gray-300 rounded"
            required
          />
        </div>

        <div className="flex flex-col">
          <label className="font-medium">Requisitos de la Empresa</label>
          
          <label className="font-medium">Educación Mínima</label>
          <input
            type="text"
            name="MinimumEducation"
            value={formData.MinimumEducation}
            onChange={handleChange}
            className="p-2 border border-gray-300 rounded"
            required
          />

          <label className="font-medium">Años de Experiencia</label>
          <input
            type="number"
            name="YearsOfExperience"
            value={formData.YearsOfExperience}
            onChange={handleChange}
            className="p-2 border border-gray-300 rounded"
            required
          />

          <label className="font-medium">Idiomas Solicitados</label>
          <input
            type="text"
            name="languages"
            value={formData.languages}
            onChange={handleChange}
            className="p-2 border border-gray-300 rounded"
            required
          />

          <label className="font-medium">Rango de Edad</label>
          <div className="flex space-x-4">
            <input
              type="number"
              name="MinimunAge"
              value={formData.MinimunAge}
              onChange={handleChange}
              className="p-2 border border-gray-300 rounded"
              placeholder="Edad Mínima"
              required
            />
            <input
              type="number"
              name="MaximunAge"
              value={formData.MaximunAge}
              onChange={handleChange}
              className="p-2 border border-gray-300 rounded"
              placeholder="Edad Máxima"
              required
            />
          </div>
        </div>

        <button
          type="submit"
          className="mt-4 px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700"
          disabled={loading} // Deshabilitar el botón mientras se está cargando
        >
          {loading ? "Publicando..." : "Publicar Vacante"}
        </button>
      </form>
    </DashboardLayout>
  );
}
