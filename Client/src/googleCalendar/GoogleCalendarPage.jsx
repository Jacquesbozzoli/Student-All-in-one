import { useState } from 'react';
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


function GoogleCalendarPage({ user }) {

    const [events, setEvents] = useState([]);
    const [errorMessage, setErrorMessage] = useState("");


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


    if (!user.googleConnected) {
        return (
            <div className="gcal-connect-page">
                <div className="gcal-connect-card">
                    <h2>Google Calendar non collegato</h2>
                    <p>
                        Collega il tuo account Google per visualizzare qui i tuoi impegni ed esportare gli appelli della sessione.
                    </p>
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
