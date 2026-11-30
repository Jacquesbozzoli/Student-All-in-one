import ExamCalendar from '../calendar/Calendar';
import TodoList from '../TodoList/TodoList';
import UniNewsPage from '../uniNews/UniNewsPage';
import GoogleCalendarPage from '../googleCalendar/GoogleCalendarPage';
import PomodoroPage from '../pomodoro/PomodoroPage';
import './DashboardPage.css';


function formatTodayItalian() {
    const formatted = new Date().toLocaleDateString("it-IT", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
    });
    return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}


function DashboardPage({ user, onNavigate }) {
    const displayName = user.username || user.email.split("@")[0];

    return (
        <div className="dashboard-page">
            <div className="dashboard-container">

                <header className="dashboard-header">
                    <div>
                        <h1>Bentornato, {displayName}</h1>
                        <p className="dashboard-subtitle">
                            Ecco il riepilogo delle tue attività di studio.
                        </p>
                    </div>
                    <span className="dashboard-date">{formatTodayItalian()}</span>
                </header>

                <div className="dashboard-grid">

                    <section className="dash-card span-2">
                        <div className="dash-card-header">
                            <h2>Prossimi appelli</h2>
                            <button type="button" className="dash-link" onClick={() => onNavigate("exams")}>
                                Apri &rarr;
                            </button>
                        </div>
                        <ExamCalendar compact />
                    </section>

                    <section className="dash-card span-2">
                        <div className="dash-card-header">
                            <h2>Google Calendar</h2>
                            <button type="button" className="dash-link" onClick={() => onNavigate("gcal")}>
                                Apri &rarr;
                            </button>
                        </div>
                        <GoogleCalendarPage user={user} compact />
                    </section>

                    <section className="dash-card span-2">
                        <div className="dash-card-header">
                            <h2>Pomodoro</h2>
                            <button type="button" className="dash-link" onClick={() => onNavigate("pomodoro")}>
                                Apri &rarr;
                            </button>
                        </div>
                        <PomodoroPage compact />
                    </section>

                    <section className="dash-card span-3">
                        <div className="dash-card-header">
                            <h2>To-Do List</h2>
                            <button type="button" className="dash-link" onClick={() => onNavigate("todos")}>
                                Apri &rarr;
                            </button>
                        </div>
                        <TodoList compact />
                    </section>

                    <section className="dash-card span-3">
                        <div className="dash-card-header">
                            <h2>Notizie Università</h2>
                            <button type="button" className="dash-link" onClick={() => onNavigate("news")}>
                                Apri &rarr;
                            </button>
                        </div>
                        <UniNewsPage compact />
                    </section>

                </div>

            </div>
        </div>
    );
}

export default DashboardPage;
