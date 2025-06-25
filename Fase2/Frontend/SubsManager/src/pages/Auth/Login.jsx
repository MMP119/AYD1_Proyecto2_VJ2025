import { useState } from "react";
import { useNavigate } from "react-router-dom";
import AuthInput from "../../components/AuthInput";
import url_fetch from '../../enviroment';
import { useAuth } from "../../context/AuthContext";

export default function Login() {
    const [form, setForm] = useState({ email: "", password: "" });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [showAdminModal, setShowAdminModal] = useState(false);
    const [adminFile, setAdminFile] = useState(null);
    const [adminFileError, setAdminFileError] = useState("");
    const [adminData, setAdminData] = useState(null); // Guarda datos del admin para navegar luego

    // Estados para verificación de email
    const [showVerifyModal, setShowVerifyModal] = useState(false);
    const [verifyCode, setVerifyCode] = useState("");
    const [verifyError, setVerifyError] = useState("");
    const [pendingUserId, setPendingUserId] = useState(null);
    const [pendingRole, setPendingRole] = useState(null);

    const navigate = useNavigate();
    const { login } = useAuth();

    const handleChange = (e) => {
        setForm({ ...form, [e.target.name]: e.target.value });
        setError(""); // Limpiar error al escribir
    };

    // Función auxiliar para login de usuario
    const handleUserLogin = (data) => {
        login({
            id: data.Id,
            name: data.Name,
            lastname: data.LastName,
            cui: data.CUI,
            gender: data.Gender,
            address: data.Address,
            phone: data.Phone,
            birthdate: data.DateOfBirth,
            email: data.Email,
            photo: data.PhotoPath,
            dpi_pdf: data.DpiPdfPath,
            role: data.entidad
        });
        navigate("/user/dashboard");
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);

        if (!form.email || !form.password) {
            setError("Todos los campos son obligatorios");
            setLoading(false);
            return;
        }

        try {
            const response = await fetch(`${url_fetch}/login`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    Email: form.email,
                    Password: form.password
                })
            });
            if (response.ok) {
                const data = await response.json();
                sessionStorage.setItem('token', data.entidad);

                // Actualiza el contexto de autenticación
                login({ id: data.Id, role: data.entidad, email: data.Email, username: data.Name });

                // Verifica si el email está validado
                if (data.IsEmailVerified === "No") {
                    setPendingUserId(data.Id);
                    setPendingRole(data.entidad);
                    setShowVerifyModal(true);
                    setLoading(false);
                    return;
                }

                if (data.entidad === "admin") {
                    setShowAdminModal(true);
                    setAdminData(data);

                } else if (data.entidad === "user") {
                    handleUserLogin(data);

                } else if (data.entidad === "company") {
                    navigate("/company/dashboard");
                }
            } else {
                const errorData = await response.json();
                setError(errorData.detail || "Error al iniciar sesion.");
            }
        } catch (err) {
            console.error("Error al iniciar sesión:", err);
            setError("Correo o contraseña incorrectos");
        } finally {
            setLoading(false);
        }
    };

    // Validación del archivo admin (puedes cambiar la lógica según tu necesidad)
    const handleAdminFileChange = (e) => {
        setAdminFile(e.target.files[0]);
        setAdminFileError("");
    };

    const handleAdminFileSubmit = async (e) => {
        e.preventDefault();
        if (!adminFile) {
            setAdminFileError("Debes seleccionar un archivo.");
            return;
        }

        const formData = new FormData();
        formData.append("file", adminFile);

        try {
            const res = await fetch(`${url_fetch}/admin/validate-archive`, {
                method: "POST",
                body: formData,
            });
            const data = await res.json();
            if (data.valid) {
                setShowAdminModal(false);
                navigate("/admin/dashboard");
            } else {
                setAdminFileError("Archivo de clave incorrecto.");
            }
        } catch (err) {
            setAdminFileError("Error al validar el archivo.");
        }
    };

    // Validación de email (modal)
    const handleVerifyEmail = async (e) => {
        e.preventDefault();
        setVerifyError("");
        try {
            const formData = new FormData();
            formData.append("Token", verifyCode);
            formData.append("UserId", pendingUserId);

            const res = await fetch(`${url_fetch}/validate-email`, {
                method: "POST",
                body: formData,
            });
            const data = await res.json();
            if (res.ok && data.status === "success") {
                // Vuelve a hacer login para obtener los datos completos y guardarlos en el contexto
                const loginRes = await fetch(`${url_fetch}/login`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        Email: form.email,
                        Password: form.password
                    })
                });
                if (loginRes.ok) {
                    const loginData = await loginRes.json();
                    if (pendingRole === "user") {
                        handleUserLogin(loginData);
                    } else if (pendingRole === "company") {
                        navigate("/company/dashboard");
                    }
                } else {
                    setVerifyError("No se pudo iniciar sesión automáticamente. Inicia sesión manualmente.");
                }
                // No es necesario cerrar el modal manualmente, el cambio de ruta lo hará
            } else {
                setVerifyError(data.detail || "Código incorrecto.");
            }
        } catch (err) {
            setVerifyError("Error al validar el código.");
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50">
            <div className="max-w-md w-full mx-4 p-8 bg-white rounded-xl shadow-lg">
                <div className="text-center mb-8">
                    <h1 className="text-3xl font-bold text-gray-800">SubsManager</h1>
                    <p className="text-gray-600 mt-2">Gestión de suscripciones</p>
                </div>

                <h2 className="text-2xl font-semibold text-center mb-6">Iniciar Sesión</h2>

                {error && (
                    <div className="mb-4 p-3 bg-red-100 text-red-700 rounded-md">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                    <AuthInput
                        label="Correo Electrónico"
                        type="email"
                        value={form.email}
                        onChange={handleChange}
                        name="email"
                        placeholder="ejemplo@correo.com"
                    />

                    <AuthInput
                        label="Contraseña"
                        type="password"
                        value={form.password}
                        onChange={handleChange}
                        name="password"
                        placeholder="••••••••"
                    />

                    <button
                        type="submit"
                        disabled={loading}
                        className={`w-full py-2 px-4 rounded-md text-white font-medium ${loading ? "bg-gray-400" : "bg-green-600 hover:bg-green-700"
                            } transition-colors`}
                    >
                        {loading ? "Cargando..." : "Iniciar Sesión"}
                    </button>

                    <div className="mt-4 text-center">
                        <a
                            href="/password-recovery"
                            className="text-blue-600 hover:underline text-sm"
                        >
                            ¿Olvidaste tu contraseña?
                        </a>
                    </div>
                </form>

                <div className="mt-6 text-center text-sm text-gray-600">
                    ¿No tienes una cuenta?{" "}
                    <a href="/register" className="text-green-600 hover:underline">
                        Regístrate
                    </a>
                </div>
            </div>

            {/* Modal para admin */}
            {showAdminModal && (
                <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-40 z-50">
                    <div className="bg-white rounded-lg shadow-lg p-8 max-w-sm w-full">
                        <h3 className="text-xl font-bold mb-4 text-center">Validación adicional de administrador</h3>
                        <form onSubmit={handleAdminFileSubmit}>
                            <label className="block mb-2 font-semibold text-gray-700">
                                Sube el archivo de clave de administrador:
                            </label>
                            <input
                                type="file"
                                accept=".ayd1"
                                onChange={handleAdminFileChange}
                                className="mb-3"
                            />
                            {adminFileError && (
                                <div className="mb-2 text-red-600 text-sm">{adminFileError}</div>
                            )}
                            <div className="flex justify-end gap-2 mt-4">
                                <button
                                    type="button"
                                    className="px-4 py-2 rounded bg-gray-200 text-gray-800 hover:bg-gray-300"
                                    onClick={() => setShowAdminModal(false)}
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    className="px-4 py-2 rounded bg-green-600 text-white hover:bg-green-700"
                                >
                                    Validar y acceder
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Modal para verificación de email */}
            {showVerifyModal && (
                <div className="fixed inset-0 flex items-center justify-center bg-gray-200 bg-opacity-200 z-50">
                    <div className="bg-white rounded-lg shadow-lg p-8 max-w-sm w-full">
                        <h3 className="text-xl font-bold mb-4 text-center">Verifica tu correo electrónico</h3>
                        <form onSubmit={handleVerifyEmail}>
                            <label className="block mb-2 font-semibold text-gray-700">
                                Ingresa el código enviado a tu correo:
                            </label>
                            <input
                                type="text"
                                value={verifyCode}
                                onChange={e => setVerifyCode(e.target.value)}
                                className="mb-3 border rounded px-2 py-1 w-full"
                            />
                            {verifyError && (
                                <div className="mb-2 text-red-600 text-sm">{verifyError}</div>
                            )}
                            <div className="flex justify-end gap-2 mt-4">
                                <button
                                    type="button"
                                    className="px-4 py-2 rounded bg-gray-200 text-gray-800 hover:bg-gray-300"
                                    onClick={() => setShowVerifyModal(false)}
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    className="px-4 py-2 rounded bg-green-600 text-white hover:bg-green-700"
                                >
                                    Validar
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
