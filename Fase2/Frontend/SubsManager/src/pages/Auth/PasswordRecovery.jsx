import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import url_fetch from '../../enviroment';

export default function PasswordRecovery() {
    const [email, setEmail] = useState("");
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [redirecting, setRedirecting] = useState(false);
    const [counter, setCounter] = useState(5);
    const navigate = useNavigate();

    useEffect(() => {
        let timer;
        if (redirecting && counter > 0) {
            timer = setTimeout(() => setCounter(counter - 1), 1000);
        } else if (redirecting && counter === 0) {
            navigate("/reset-password", { state: { email } });
        }
        return () => clearTimeout(timer);
    }, [redirecting, counter, navigate, email]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setMessage("");
        setError("");
        try {
            const res = await fetch(`${url_fetch}/password-recovery`, {
                method: "POST",
                body: new URLSearchParams({ Email: email }),
                headers: {
                    "Content-Type": "application/x-www-form-urlencoded"
                }
            });
            if (res.ok) {
                setMessage("Recibirás un mensaje con instrucciones para restablecer tu contraseña.");
                setRedirecting(true);
                setCounter(5);
            } else {
                const errorData = await res.json();
                if (errorData.detail) {
                    setError(errorData.detail);
                } else {
                    setError("Ocurrió un error al procesar tu solicitud. Intenta nuevamente.");
                }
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
                <h2 className="text-2xl font-semibold text-center mb-6">Recuperar contraseña</h2>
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
                            placeholder="ejemplo@correo.com"
                            disabled={redirecting}
                        />
                    </div>
                    <button
                        type="submit"
                        disabled={loading || redirecting}
                        className={`w-full py-2 rounded-md text-white font-medium ${loading || redirecting ? "bg-gray-400" : "bg-blue-600 hover:bg-blue-700"}`}
                    >
                        {loading ? "Enviando..." : "Solicitar código"}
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