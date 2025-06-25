import { useState } from "react";
import { useNavigate } from "react-router-dom";
import AuthInput from "../../components/AuthInput";
import url_fetch from '../../enviroment';

export default function Register() {
    const [mode, setMode] = useState("user");
    const [userForm, setUserForm] = useState({
        Name: "",
        LastName: "",
        CUI: "",
        Gender: "",
        Address: "",
        Phone: "",
        DateOfBirth: "",
        Email: "",
        Password: "",
        ConfirmPassword: "" // Nuevo campo para usuario
    });
    const [userPhoto, setUserPhoto] = useState(null);
    const [userDpiPdf, setUserDpiPdf] = useState(null);

    const [companyForm, setCompanyForm] = useState({
        CompanyName: "",
        NIT: "",
        Address: "",
        Phone: "",
        LineOfBusiness: "",
        Email: "",
        Password: "",
        ConfirmPassword: "" // Nuevo campo
    });
    const [companyImage, setCompanyImage] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const navigate = useNavigate();

    const handleUserChange = e => {
        setUserForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
        setError("");
    };

    const handleUserFileChange = e => {
        if (e.target.name === "Photo") setUserPhoto(e.target.files[0]);
        if (e.target.name === "DpiPdf") setUserDpiPdf(e.target.files[0]);
    };

    const handleCompanyChange = e => {
        setCompanyForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
        setError("");
    };

    const validateFields = obj => Object.values(obj).every(v => typeof v === 'string' ? v.trim() !== "" : !!v);

    const validatePassword = (password) => {
        return (
            password.length >= 8 &&
            /[a-z]/.test(password) &&
            /[A-Z]/.test(password) &&
            /[0-9]/.test(password)
        );
    };

    const handleUserRegister = async e => {
        e.preventDefault();
        setError("");
        if (!validateFields(userForm) || !userPhoto || !userDpiPdf) {
            setError("Todos los campos y archivos son obligatorios.");
            return;
        }
        if (userForm.Password !== userForm.ConfirmPassword) {
            setError("Las contraseñas no coinciden.");
            return;
        }
        if (!validatePassword(userForm.Password)) {
            setError("La contraseña debe tener al menos 8 caracteres, una minúscula, una mayúscula y un número.");
            return;
        }
        setLoading(true);
        try {
            const formData = new FormData();
            Object.entries(userForm).forEach(([key, value]) => {
                if (key !== "ConfirmPassword") formData.append(key, value);
            });
            formData.append("Photo", userPhoto);
            formData.append("DpiPdf", userDpiPdf);

            const res = await fetch(`${url_fetch}/register/user`, {
                method: "POST",
                body: formData
            });
            if (!res.ok) {
                const data = await res.json();
                setError(data.detail || "Error en el registro.");
            } else {
                navigate("/");
            }
        } catch {
            setError("Error en el registro. Intenta nuevamente.");
        } finally {
            setLoading(false);
        }
    };

    const handleCompanyRegister = async e => {
        e.preventDefault();
        setError("");
        if (!validateFields(companyForm) || !companyImage) {
            setError("Todos los campos son obligatorios, incluyendo la imagen.");
            return;
        }
        if (companyForm.Password !== companyForm.ConfirmPassword) {
            setError("Las contraseñas no coinciden.");
            return;
        }
        if (!validatePassword(companyForm.Password)) {
            setError("La contraseña debe tener al menos 8 caracteres, una minúscula, una mayúscula y un número.");
            return;
        }
        setLoading(true);
        try {
            const formData = new FormData();
            // No enviar ConfirmPassword al backend
            Object.entries(companyForm).forEach(([key, value]) => {
                if (key !== "ConfirmPassword") formData.append(key, value);
            });
            formData.append("Image", companyImage);

            const res = await fetch(`${url_fetch}/register/company`, {
                method: "POST",
                body: formData
            });
            if (!res.ok) {
                const data = await res.json();
                setError(data.detail || "Error en el registro.");
            } else {
                navigate("/");
            }
        } catch {
            setError("Error en el registro. Intenta nuevamente.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50">
            <div className="max-w-md w-full mx-4 p-8 bg-white rounded-xl shadow-lg">
                <div className="flex justify-center mb-6">
                    <button
                        type="button"
                        onClick={() => setMode("user")}
                        className={`px-4 py-2 font-medium rounded-2xl ${mode === "user" ? "bg-green-600 text-white" : "bg-gray-200"}`}>
                        Registrarse como usuario
                    </button>
                    <button
                        type="button"
                        onClick={() => setMode("company")}
                        className={`ml-2 px-4 py-2 font-medium rounded-2xl ${mode === "company" ? "bg-green-600 text-white" : "bg-gray-200"}`}>
                        Registrarse como empresa
                    </button>
                </div>
                {error && <div className="mb-4 p-3 bg-red-100 text-red-700 rounded-md">{error}</div>}

                {mode === "user" ? (
                    <form onSubmit={handleUserRegister} className="space-y-4" encType="multipart/form-data">
                        <AuthInput label="Nombre" name="Name" value={userForm.Name} onChange={handleUserChange} />
                        <AuthInput label="Apellido" name="LastName" value={userForm.LastName} onChange={handleUserChange} />
                        <AuthInput label="CUI" name="CUI" value={userForm.CUI} onChange={handleUserChange} />
                        <div>
                            <label className="block mb-1 font-medium">Género</label>
                            <select
                                name="Gender"
                                value={userForm.Gender}
                                onChange={handleUserChange}
                                className="block w-full px-3 py-2 border rounded-md"
                                required
                            >
                                <option value="">Selecciona género</option>
                                <option value="Femenino">Femenino</option>
                                <option value="Masculino">Masculino</option>
                            </select>
                        </div>
                        <AuthInput label="Dirección" name="Address" value={userForm.Address} onChange={handleUserChange} />
                        <AuthInput label="Teléfono" name="Phone" value={userForm.Phone} onChange={handleUserChange} />
                        <AuthInput label="Fecha de Nacimiento" name="DateOfBirth" type="date" value={userForm.DateOfBirth} onChange={handleUserChange} />
                        <AuthInput label="Correo" name="Email" type="email" value={userForm.Email} onChange={handleUserChange} />
                        <AuthInput label="Contraseña" name="Password" type="password" value={userForm.Password} onChange={handleUserChange} />
                        <AuthInput label="Confirmar Contraseña" name="ConfirmPassword" type="password" value={userForm.ConfirmPassword} onChange={handleUserChange} />
                        <div>
                            <label className="block mb-1 font-medium">Foto de usuario</label>
                            <input
                                type="file"
                                name="Photo"
                                accept="image/*"
                                onChange={handleUserFileChange}
                                className="block w-full"
                                required
                            />
                        </div>
                        <div>
                            <label className="block mb-1 font-medium">DPI (PDF)</label>
                            <input
                                type="file"
                                name="DpiPdf"
                                accept="application/pdf"
                                onChange={handleUserFileChange}
                                className="block w-full"
                                required
                            />
                        </div>
                        <button
                            type="submit"
                            disabled={loading}
                            className={`w-full py-2 rounded-md text-white font-medium ${loading ? "bg-gray-400" : "bg-blue-600 hover:bg-blue-700"}`}>
                            {loading ? "Enviando..." : "Registrarse"}
                        </button>
                        <button
                            type="button"
                            onClick={() => navigate("/")}
                            className="w-full py-2 rounded-md text-gray-700 font-medium bg-gray-200 hover:bg-gray-300">
                            Volver al inicio
                        </button>
                    </form>
                ) : (
                    <form onSubmit={handleCompanyRegister} className="space-y-4" encType="multipart/form-data">
                        <AuthInput label="Nombre de la Empresa" name="CompanyName" value={companyForm.CompanyName} onChange={handleCompanyChange} />
                        <AuthInput label="NIT" name="NIT" value={companyForm.NIT} onChange={handleCompanyChange} />
                        <AuthInput label="Dirección" name="Address" value={companyForm.Address} onChange={handleCompanyChange} />
                        <AuthInput label="Teléfono" name="Phone" value={companyForm.Phone} onChange={handleCompanyChange} />
                        <AuthInput label="Line of Business" name="LineOfBusiness" value={companyForm.LineOfBusiness} onChange={handleCompanyChange} />
                        <AuthInput label="Correo" name="Email" type="email" value={companyForm.Email} onChange={handleCompanyChange} />
                        <AuthInput label="Contraseña" name="Password" type="password" value={companyForm.Password} onChange={handleCompanyChange} />
                        <AuthInput label="Confirmar Contraseña" name="ConfirmPassword" type="password" value={companyForm.ConfirmPassword} onChange={handleCompanyChange} />
                        <div>
                            <label className="block mb-1 font-medium">Imagen de la Empresa</label>
                            <input
                                type="file"
                                accept="image/*"
                                onChange={e => setCompanyImage(e.target.files[0])}
                                className="block w-full"
                                required
                            />
                        </div>
                        <button
                            type="submit"
                            disabled={loading}
                            className={`w-full py-2 rounded-md text-white font-medium ${loading ? "bg-gray-400" : "bg-blue-600 hover:bg-blue-700"}`}>
                            {loading ? "Enviando..." : "Registrarse"}
                        </button>
                        <button
                            type="button"
                            onClick={() => navigate("/")}
                            className="w-full py-2 rounded-md text-gray-700 font-medium bg-gray-200 hover:bg-gray-300">
                            Volver al inicio
                        </button>
                    </form>
                )}
            </div>
        </div>
    );
}
