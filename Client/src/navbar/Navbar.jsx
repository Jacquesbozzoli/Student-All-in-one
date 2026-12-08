import { useState, useEffect, useRef } from 'react';
import { logout, updateUsername, disconnectGoogle } from '../auth/AuthAPI';
import './Navbar.css';


function getNavButtonClass(isActive) {
    if (isActive) {
        return "nav-tab active";
    }
    return "nav-tab";
}


function Navbar({ user, activeView, onChangeView, onUpdateUser, onLogout }) {

    const [menuOpen, setMenuOpen] = useState(false);
    const [editingUsername, setEditingUsername] = useState(false);
    const [usernameInput, setUsernameInput] = useState("");
    const menuRef = useRef(null);


    useEffect(() => {
        function handleClickOutside(event) {
            if (menuRef.current && !menuRef.current.contains(event.target)) {
                setMenuOpen(false);
                setEditingUsername(false);
            }
        }

        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);


    function startEditingUsername() {
        setUsernameInput(user.username || "");
        setEditingUsername(true);
    }

    function handleSaveUsername(event) {
        event.preventDefault();
        if (!usernameInput.trim()) return;

        updateUsername(usernameInput.trim()).then(result => {
            if (result.user) {
                onUpdateUser(result.user);
                setEditingUsername(false);
            }
        });
    }

    function handleDisconnectGoogle() {
        disconnectGoogle().then(result => {
            if (result.user) {
                onUpdateUser(result.user);
            }
        });
    }

    function handleLogout() {
        logout().then(() => {
            setMenuOpen(false);
            onLogout();
        });
    }


    const displayName = user.username || user.email.split("@")[0];


    return (
        <nav className="app-navbar">
            <div className="app-nav-links">
                <div className="app-brand" onClick={() => onChangeView("dashboard")}>
                    <img src="/logo.png" alt="Logo" className="app-logo" />
                    <span>Student All-in-One</span>
                </div>

                <button
                    type="button"
                    className={getNavButtonClass(activeView === "dashboard")}
                    onClick={() => onChangeView("dashboard")}
                >
                    Dashboard
                </button>

                <button
                    type="button"
                    className={getNavButtonClass(activeView === "exams")}
                    onClick={() => onChangeView("exams")}
                >
                    Sessione Esami
                </button>

                <button
                    type="button"
                    className={getNavButtonClass(activeView === "todos")}
                    onClick={() => onChangeView("todos")}
                >
                    To-Do List
                </button>

                <button
                    type="button"
                    className={getNavButtonClass(activeView === "gcal")}
                    onClick={() => onChangeView("gcal")}
                >
                    Google Calendar
                </button>

                <button
                    type="button"
                    className={getNavButtonClass(activeView === "news")}
                    onClick={() => onChangeView("news")}
                >
                    Notizie Uni
                </button>

                <button
                    type="button"
                    className={getNavButtonClass(activeView === "pomodoro")}
                    onClick={() => onChangeView("pomodoro")}
                >
                    Pomodoro
                </button>
            </div>

            <div className="app-nav-menu" ref={menuRef}>
                <button
                    type="button"
                    className="btn-hamburger"
                    aria-label="Menu utente"
                    onClick={() => setMenuOpen(prev => !prev)}
                >
                    <img src="/user.png" alt="Utente" className="app-user" />
                    <span className="hamburger-icon">
                        <span className="hamburger-line"></span>
                        <span className="hamburger-line"></span>
                        <span className="hamburger-line"></span>
                    </span>
                </button>

                {menuOpen && (
                    <div className="nav-dropdown">
                        <div className="nav-dropdown-user">
                            <span className="nav-dropdown-label">Accesso effettuato come</span>
                            <span className="app-user-name">{displayName}</span>
                            <span className="app-user-email">{user.email}</span>
                        </div>

                        {editingUsername ? (
                            <form className="nav-username-form" onSubmit={handleSaveUsername}>
                                <input
                                    type="text"
                                    placeholder="Nuovo username..."
                                    value={usernameInput}
                                    onChange={e => setUsernameInput(e.target.value)}
                                />
                                <div className="nav-username-actions">
                                    <button type="submit" className="btn-save-username">
                                        Salva
                                    </button>
                                    <button
                                        type="button"
                                        className="btn-cancel-username"
                                        onClick={() => setEditingUsername(false)}
                                    >
                                        Annulla
                                    </button>
                                </div>
                            </form>
                        ) : (
                            <button
                                type="button"
                                className="btn-edit-username"
                                onClick={startEditingUsername}
                            >
                                Imposta username
                            </button>
                        )}

                        {user.googleConnected && (
                            <button
                                type="button"
                                className="btn-disconnect-google"
                                onClick={handleDisconnectGoogle}
                            >
                                Scollega Google
                            </button>
                        )}

                        <button
                            type="button"
                            className="btn-logout"
                            onClick={handleLogout}
                        >
                            Logout
                        </button>
                    </div>
                )}
            </div>
        </nav>
    );
}

export default Navbar;
