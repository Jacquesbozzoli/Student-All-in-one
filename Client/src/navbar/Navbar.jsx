import { logout } from '../auth/AuthAPI';
import './Navbar.css';


function getNavButtonClass(isActive) {
    if (isActive) {
        return "nav-tab active";
    }
    return "nav-tab";
}


function Navbar({ user, activeView, onChangeView, onLogout }) {

    function handleLogout() {
        logout().then(() => {
            onLogout();
        });
    }


    return (
        <nav className="app-navbar">
            <div className="app-nav-links">
                <div className="app-brand">
                    <img src="/logo.png" alt="Logo" className="app-logo" />
                    <span>Student All-in-One</span>
                </div>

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
            </div>

            <div className="app-nav-user">
                <span className="app-user-email">{user.email}</span>
                <button
                    type="button"
                    className="btn-logout"
                    onClick={handleLogout}
                >
                    Logout
                </button>
            </div>
        </nav>
    );
}

export default Navbar;
