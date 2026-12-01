import { useState, useEffect } from 'react';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/react/daygrid';
import classicThemePlugin from '@fullcalendar/react/themes/classic';
import itLocale from '@fullcalendar/react/locales/it';
import '@fullcalendar/react/skeleton.css';
import '@fullcalendar/react/themes/classic/theme.css';
import '@fullcalendar/react/themes/classic/palette.css';
import { GOOGLE_LOGIN_URL } from '../auth/AuthAPI';
import { getGoogleEvents } from './GCalAPI';
import './GoogleCalendarPage.css';


function formatEventStart(event) {
    if (event.allDay) {
        return new Date(`${event.start}T00:00:00`).toLocaleDateString("it-IT", {
            weekday: "short",
            day: "numeric",
            month: "short",
        });
    }
    return new Date(event.start).toLocaleString("it-IT", {
        weekday: "short",
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
    });
}


function getInitialGoogleError() {
    const params = new URLSearchParams(window.location.search);
    if (params.get("google") === "conflict") {
        return "Questo account Google è già collegato a un altro profilo.";
    }
    return "";
}


function GoogleCalendarPage({ user, compact = false }) {

    const [events, setEvents] = useState([]);
    const [errorMessage, setErrorMessage] = useState(getInitialGoogleError);


    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        if (params.has("google")) {
            window.history.replaceState({}, "", window.location.pathname);
        }
    }, []);


    useEffect(() => {
        if (!compact || !user.googleConnected) return;

        const now = new Date();
        const nextDays = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

        getGoogleEvents(now.toISOString(), nextDays.toISOString())
        .then(loadedEvents => {
            if (!loadedEvents) {
                setErrorMessage("Impossibile caricare gli eventi da Google Calendar.");
                return;
            }
            setEvents(loadedEvents);
        });
    }, [compact, user.googleConnected]);


    function handleConnectGoogle() {
        window.location.href = GOOGLE_LOGIN_URL;
    }

    function handleDatesSet(info) {
        setErrorMessage("");
        getGoogleEvents(info.startStr, info.endStr)
        .then(loadedEvents => {
            if (!loadedEvents) {
                setErrorMessage("Impossibile caricare gli eventi da Google Calendar.");
                return;
            }
            setEvents(loadedEvents);
        });
    }


    if (compact) {
        if (!user.googleConnected) {
            return (
                <div className="gcal-compact-connect">
                    {errorMessage && (
                        <div className="gcal-error-banner">{errorMessage}</div>
                    )}
                    <p className="gcal-compact-empty">Google Calendar non collegato.</p>
                    <button type="button" className="btn-connect-google" onClick={handleConnectGoogle}>
                        Collega Google Calendar
                    </button>
                </div>
            );
        }

        if (errorMessage) {
            return <div className="gcal-error-banner">{errorMessage}</div>;
        }

        if (events.length === 0) {
            return <p className="gcal-compact-empty">Nessun impegno nei prossimi 7 giorni.</p>;
        }

        return (
            <div className="gcal-compact-list">
                {events.slice(0, 4).map(event => (
                    <div key={event.id} className="gcal-compact-item">
                        <span className="gcal-compact-title">{event.title}</span>
                        <span className="gcal-compact-date">{formatEventStart(event)}</span>
                    </div>
                ))}
            </div>
        );
    }


    if (!user.googleConnected) {
        return (
            <div className="gcal-connect-page">
                <div className="gcal-connect-card">
                    <h2>Google Calendar non collegato</h2>
                    <p>
                        Collega il tuo account Google per visualizzare qui i tuoi impegni ed esportare gli appelli della sessione.
                    </p>
                    {errorMessage && (
                        <div className="gcal-error-banner">{errorMessage}</div>
                    )}
                    <button
                        type="button"
                        className="btn-connect-google"
                        onClick={handleConnectGoogle}
                    >
                        Collega Google Calendar
                    </button>
                </div>
            </div>
        );
    }


    return (
        <div className="gcal-page">
            {errorMessage && (
                <div className="gcal-error-banner">{errorMessage}</div>
            )}

            <main className="gcal-calendar-box" data-color-scheme="dark">
                <FullCalendar
                    plugins={[dayGridPlugin, classicThemePlugin]}
                    initialView="dayGridMonth"
                    headerToolbar={{
                        start: 'title',
                        end: 'today prev,next',
                    }}
                    locale={itLocale}
                    height="100%"
                    events={events}
                    datesSet={handleDatesSet}
                />
            </main>
        </div>
    );
}

export default GoogleCalendarPage;
