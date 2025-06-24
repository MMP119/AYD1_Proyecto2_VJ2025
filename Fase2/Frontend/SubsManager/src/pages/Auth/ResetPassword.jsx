import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import url_fetch from '../../enviroment';

export default function ResetPassword() {
    const [email, setEmail] = useState("");
    const [code, setCode] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [redirecting, setRedirecting] = useState(false);
    const [counter, setCounter] = useState(5);
    const navigate = useNavigate();

    // Validación de contraseña segura
    const isPasswordValid = (pwd) => {
        return (
            pwd.length >= 8 &&
            /[a-z]/.test(pwd) &&
            /[A-Z]/.test(pwd) &&
            /\d/.test(pwd)
        );
    };

    useEffect(() => {
        let timer;
        if (redirecting && counter > 0) {
            timer = setTimeout(() => setCounter(counter - 1), 1000);
        } else if (redirecting && counter === 0) {
            navigate("/");
        }
        return () => clearTimeout(timer);
    }, [redirecting, counter, navigate]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setMessage("");
        setError("");

        // remover espacios en blanco al inicio y al final del código
        const trimmedCode = code.trim(); 

        if (password !== confirmPassword) {
            setError("Las contraseñas no coinciden.");
            return;
        }
        if (!isPasswordValid(password)) {
            setError("La contraseña debe tener al menos 8 caracteres, una minúscula, una mayúscula y un dígito.");
            return;
        }

        setLoading(true);
        try {
            const res = await fetch(`${url_fetch}/reset-password`, {
                method: "POST",
                headers: { "Content-Type": "application/x-www-form-urlencoded" },
                body: new URLSearchParams({
                    Email: email,
                    Token: trimmedCode, // <-- aquí usas el valor sin espacios
                    NewPassword: password
                })
            });
            if (res.ok) {
                setMessage("¡Contraseña restablecida exitosamente! Ahora puedes iniciar sesión.");
                setRedirecting(true);
                setCounter(5);
            } else {
                const errorData = await res.json();
                console.log(errorData);
                setError(errorData.detail || "No se pudo restablecer la contraseña.");
            }
        } catch {
            setError("Error de conexión. Intenta más tarde.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50">
            <div className="max-w-md w-full mx-4 p-8 bg-white rounded-xl shadow-lg">
                <h2 className="text-2xl font-semibold text-center mb-6">Restablecer contraseña</h2>
                {message && (
                    <div className="mb-4 p-3 bg-green-100 text-green-700 rounded-md">
                        {message}
                        {redirecting && (
                            <div className="mt-2 text-sm text-gray-700">
                                Redirigiendo en {counter} segundo{counter !== 1 && "s"}...
                            </div>
                        )}
                    </div>
                )}
                {error && <div className="mb-4 p-3 bg-red-100 text-red-700 rounded-md">{error}</div>}
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block mb-1 font-medium">Correo electrónico</label>
                        <input
                            type="email"
                            className="w-full px-3 py-2 border rounded-md"
                            value={email}
                            onChange={e => setEmail(e.target.value)}
                            required
                            disabled={redirecting}
                        />
                    </div>
                    <div>
                        <label className="block mb-1 font-medium">Código recibido</label>
                        <input
                            type="text"
                            className="w-full px-3 py-2 border rounded-md"
                            value={code}
                            onChange={e => setCode(e.target.value)}
                            required
                            disabled={redirecting}
                        />
                    </div>
                    <div>
                        <label className="block mb-1 font-medium">Nueva contraseña</label>
                        <input
                            type="password"
                            className="w-full px-3 py-2 border rounded-md"
                            value={password}
                            onChange={e => setPassword(e.target.value)}
                            required
                            disabled={redirecting}
                        />
                        <span className="text-xs text-gray-500">
                            Mínimo 8 caracteres, una minúscula, una mayúscula y un dígito.
                        </span>
                    </div>
                    <div>
                        <label className="block mb-1 font-medium">Confirmar nueva contraseña</label>
                        <input
                            type="password"
                            className="w-full px-3 py-2 border rounded-md"
                            value={confirmPassword}
                            onChange={e => setConfirmPassword(e.target.value)}
                            required
                            disabled={redirecting}
                        />
                    </div>
                    <button
                        type="submit"
                        disabled={loading || redirecting}
                        className={`w-full py-2 rounded-md text-white font-medium ${loading || redirecting ? "bg-gray-400" : "bg-green-600 hover:bg-green-700"}`}
                    >
                        {loading ? "Procesando..." : "Restablecer contraseña"}
                    </button>
                </form>
                <div className="mt-6 text-center">
                    <a
                        href="/"
                        className="text-blue-600 hover:underline text-sm"
                    >
                        Volver al inicio de sesión
                    </a>
                </div>
            </div>
        </div>
    );
}