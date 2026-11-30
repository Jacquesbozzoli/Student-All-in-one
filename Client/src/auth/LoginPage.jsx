import { useState } from 'react';
import { login, register, GOOGLE_LOGIN_URL } from './AuthAPI';
import './LoginPage.css';


function getInitialError() {
    const params = new URLSearchParams(window.location.search);
    if (params.get("login") === "error") {
        return "Accesso con Google non riuscito. Riprova.";
    }
    return "";
}


function LoginPage({ onLoginSuccess }) {

    const [isRegister, setIsRegister] = useState(false);
    const [username, setUsername] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [errorMessage, setErrorMessage] = useState(getInitialError);


    function handleSubmit(event) {
        event.preventDefault();
        setErrorMessage("");

        const request = isRegister
            ? register(email, password, username)
            : login(email, password);

        request.then(result => {
            if (result.error) {
                setErrorMessage(result.error);
                return;
            }
            onLoginSuccess(result.user);
        });
    }

    function handleGoogleLogin() {
        window.location.href = GOOGLE_LOGIN_URL;
    }

    function toggleMode() {
        setIsRegister(prev => !prev);
        setErrorMessage("");
    }


    let titleText = "Accedi";
    let toggleQuestion = "Non hai un account?";
    let toggleActionText = "Registrati";
    if (isRegister) {
        titleText = "Registrati";
        toggleQuestion = "Hai già un account?";
        toggleActionText = "Accedi";
    }


    return (
        <div className="login-page">
            <div className="login-card">
                <h1 className="login-brand">Student All-in-One</h1>
                <h2 className="login-title">{titleText}</h2>

                <form className="login-form" onSubmit={handleSubmit}>
                    {isRegister && (
                        <label className="login-field">
                            <span>Username</span>
                            <input
                                type="text"
                                placeholder="Il tuo nome o nickname"
                                value={username}
                                onChange={e => setUsername(e.target.value)}
                                required
                            />
                        </label>
                    )}

                    <label className="login-field">
                        <span>Email</span>
                        <input
                            type="email"
                            placeholder="nome@esempio.it"
                            value={email}
                            onChange={e => setEmail(e.target.value)}
                            required
                        />
                    </label>

                    <label className="login-field">
                        <span>Password</span>
                        <input
                            type="password"
                            placeholder="Almeno 8 caratteri"
                            value={password}
                            onChange={e => setPassword(e.target.value)}
                            required
                        />
                    </label>

                    {errorMessage && (
                        <p className="login-error">{errorMessage}</p>
                    )}

                    <button type="submit" className="btn-auth-primary">
                        {titleText}
                    </button>
                </form>

                <div className="login-divider">oppure</div>

                <button
                    type="button"
                    className="btn-auth-google"
                    onClick={handleGoogleLogin}
                >
                    Accedi con Google
                </button>

                <p className="login-switch">
                    {toggleQuestion}{" "}
                    <button type="button" onClick={toggleMode}>
                        {toggleActionText}
                    </button>
                </p>
            </div>
        </div>
    );
}

export default LoginPage;
