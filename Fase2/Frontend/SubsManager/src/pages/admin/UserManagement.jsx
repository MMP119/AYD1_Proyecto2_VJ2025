import { useEffect, useRef, useState } from "react";
import DashboardLayout from "../../components/DashboardLayout";
import url_fetch from '../../enviroment';

function EditUserModal({ user, open, onClose, onSave }) {
  const [form, setForm] = useState(user || {});

  useEffect(() => {
    setForm(user || {});
  }, [user]);

  if (!open) return null;

  const handleChange = e => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async e => {
    e.preventDefault();
    await onSave(form);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
      <div className="bg-white p-6 rounded shadow-lg w-full max-w-md">
        <h2 className="text-xl font-bold mb-4">Editar Usuario</h2>
        <form onSubmit={handleSubmit} className="space-y-3">
          <input name="Name" value={form.Name || ""} onChange={handleChange} className="w-full border p-2 rounded" placeholder="Nombre" />
          <input name="LastName" value={form.LastName || ""} onChange={handleChange} className="w-full border p-2 rounded" placeholder="Apellido" />
          <input name="CUI" value={form.CUI || ""} onChange={handleChange} className="w-full border p-2 rounded" placeholder="CUI" />
          <select name="Gender" value={form.Gender || ""} onChange={handleChange} className="w-full border p-2 rounded">
            <option value="">Género</option>
            <option value="Masculino">Masculino</option>
            <option value="Femenino">Femenino</option>
          </select>
          <input name="Address" value={form.Address || ""} onChange={handleChange} className="w-full border p-2 rounded" placeholder="Dirección" />
          <input name="Phone" value={form.Phone || ""} onChange={handleChange} className="w-full border p-2 rounded" placeholder="Teléfono" />
          <input name="DateOfBirth" type="date" value={form.DateOfBirth ? form.DateOfBirth.substring(0,10) : ""} onChange={handleChange} className="w-full border p-2 rounded" placeholder="Fecha de nacimiento" />
          <div className="flex justify-end gap-2 mt-4">
            <button type="button" onClick={onClose} className="px-3 py-1 rounded bg-gray-300 hover:bg-gray-400">Cancelar</button>
            <button type="submit" className="px-3 py-1 rounded bg-blue-600 text-white hover:bg-blue-700">Guardar</button>
          </div>
        </form>
      </div>
    </div>
  );
}

function UserActionsMenu({ user, onEdit, onDeactivate, disabled }) {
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
        <div className="absolute right-0 mt-1 w-32 bg-white border rounded shadow z-10">
          <button
            className="block w-full text-left px-4 py-2 hover:bg-blue-100"
            onClick={() => { setOpen(false); onEdit(user); }}
            disabled={disabled}
          >
            Editar
          </button>
          <button
            className="block w-full text-left px-4 py-2 hover:bg-red-100 text-red-700"
            onClick={() => { setOpen(false); onDeactivate(user.UserId); }}
            disabled={disabled || user.Active !== 'Active'}
          >
            Dar de baja
          </button>
        </div>
      )}
    </div>
  );
}

export default function UserManagement() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);
  const [error, setError] = useState("");
  const [editUser, setEditUser] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);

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
        // Actualiza solo el estado del usuario a 'Disabled'
        setUsers(prev =>
          prev.map(u =>
            u.UserId === userId ? { ...u, Active: "Disabled" } : u
          )
        );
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

  // Editar usuario
  const handleEdit = (user) => {
    setEditUser(user);
    setModalOpen(true);
  };

  const handleSave = async (form) => {
    setError("");
    setProcessingId(form.UserId);
    try {
      const res = await fetch(`${url_fetch}/users/${form.UserId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (res.ok) {
        const updated = await res.json();
        setUsers(prev => prev.map(u => u.UserId === updated.UserId ? updated : u));
        setModalOpen(false);
      } else {
        const data = await res.json();
        setError(data.detail || "Error al actualizar el usuario.");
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
                  <UserActionsMenu
                    user={user}
                    onEdit={handleEdit}
                    onDeactivate={handleDeactivate}
                    disabled={processingId === user.UserId}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <EditUserModal
        user={editUser}
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSave={handleSave}
      />
    </DashboardLayout>
  );
}
