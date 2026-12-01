import { useState, useEffect } from "react";
import { getMe } from "./auth/AuthAPI";
import LoginPage from "./auth/LoginPage";
import Navbar from "./navbar/Navbar";
import DashboardPage from "./dashboard/DashboardPage";
import ExamCalendar from "./calendar/Calendar";
import TodoList from "./TodoList/TodoList";
import GoogleCalendarPage from "./googleCalendar/GoogleCalendarPage";
import UniNewsPage from "./uniNews/UniNewsPage";
import PomodoroPage from "./pomodoro/PomodoroPage";

function getInitialView() {
    const params = new URLSearchParams(window.location.search);
    if (params.get("google") === "conflict") {
        return "gcal";
    }
    return "dashboard";
}

function App() {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [activeView, setActiveView] = useState(getInitialView);

    useEffect(() => {
        getMe().then(loggedUser => {
            setUser(loggedUser);
            setLoading(false);
        });
    }, []);

    if (loading) return null;
    if (!user) return <LoginPage onLoginSuccess={setUser} />;

    return (
        <>
            <Navbar
                user={user}
                activeView={activeView}
                onChangeView={setActiveView}
                onUpdateUser={setUser}
                onLogout={() => setUser(null)}
            />
            {activeView === "dashboard" && <DashboardPage user={user} onNavigate={setActiveView} />}
            {activeView === "exams" && <ExamCalendar />}
            {activeView === "todos" && <TodoList />}
            {activeView === "gcal" && <GoogleCalendarPage user={user} />}
            {activeView === "news" && <UniNewsPage />}
            {activeView === "pomodoro" && <PomodoroPage />}
        </>
    );
}

export default App;
