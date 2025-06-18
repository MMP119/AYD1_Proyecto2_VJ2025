import { useEffect, useState } from "react";
import DashboardLayout from "../../components/DashboardLayout";
import url_fetch from '../../enviroment';

export default function UserManagement() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);
  const [error, setError] = useState("");

  // Cargar todos los usuarios
  useEffect(() => {
    async function fetchUsers() {
      try {
        const res = await fetch(`${url_fetch}/users`);
        const data = await res.json();
        setUsers(data);
      } catch (e) {
        setError("No se pudieron cargar los usuarios.");
      } finally {
        setLoading(false);
      }
    }
    fetchUsers();
  }, []);

  // Dar de baja usuario
  const handleDeactivate = async (userId) => {
    setError("");
    if (!confirm("¿Seguro que deseas desactivar este usuario?")) return;
    setProcessingId(userId);
    try {
      const res = await fetch(
        `${url_fetch}/users/${userId}`,
        { method: "DELETE" }
      );
      if (res.ok) {
        setUsers(prev => prev.filter(u => u.UserId !== userId));
      } else {
        const data = await res.json();
        setError(data.message || "Error al desactivar el usuario.");
      }
    } catch {
      setError("Error de red. Intenta nuevamente.");
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <DashboardLayout>
      <h1 className="text-2xl font-bold mb-4">Gestión de Usuarios</h1>

      {loading ? (
        <p>Cargando usuarios...</p>
      ) : error ? (
        <p className="text-red-600 mb-4">{error}</p>
      ) : users.length === 0 ? (
        <p>No hay usuarios registrados.</p>
      ) : (
        <table className="w-full text-left border">
          <thead className="bg-gray-200">
            <tr>
              <th className="p-2">Nombre</th>
              <th className="p-2">Apellido</th>
              <th className="p-2">CUI</th>
              <th className="p-2">Género</th>
              <th className="p-2">Dirección</th>
              <th className="p-2">Teléfono</th>
              <th className="p-2">Fecha Nac.</th>
              <th className="p-2">Correo</th>
              <th className="p-2">Estado</th>
              <th className="p-2">Acción</th>
            </tr>
          </thead>
          <tbody>
            {users.map(user => (
              <tr key={user.UserId} className="border-t">
                <td className="p-2">{user.Name}</td>
                <td className="p-2">{user.LastName}</td>
                <td className="p-2">{user.CUI}</td>
                <td className="p-2">{user.Gender}</td>
                <td className="p-2">{user.Address}</td>
                <td className="p-2">{user.Phone}</td>
                <td className="p-2">{user.DateOfBirth}</td>
                <td className="p-2">{user.Email}</td>
                <td className="p-2">
                  <span className={`px-2 py-1 rounded-full ${user.Active === 'Active' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'} font-semibold text-xs`}>
                    {user.Active}
                  </span>
                </td>
                <td className="p-2">
                  <button
                    onClick={() => handleDeactivate(user.UserId)}
                    disabled={processingId === user.UserId || user.Active !== 'Active'}
                    className="px-2 py-1 rounded text-white bg-red-600 hover:bg-red-700 disabled:opacity-50"
                  >
                    Dar de baja
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </DashboardLayout>
  );
}
