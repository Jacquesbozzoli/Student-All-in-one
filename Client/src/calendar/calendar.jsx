import { useState } from 'react';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/react/daygrid';
import interactionPlugin from '@fullcalendar/react/interaction';
import classicThemePlugin from '@fullcalendar/react/themes/classic';
import itLocale from '@fullcalendar/react/locales/it';
import '@fullcalendar/react/skeleton.css';
import '@fullcalendar/react/themes/classic/theme.css';
import '@fullcalendar/react/themes/classic/palette.css';

function ExamCalendar() {
    const [exams, setExams] = useState([]);

    const events = exams.flatMap((exam) =>
        exam.sessions.map((session) => ({
            id: String(session.id),
            title: `${exam.name} (${session.sessionType}) - ${exam.cfu} CFU`,
            date: session.examDate,
            color: exam.color,
            extendedProps: {
                examId: exam.id,
                cfu: exam.cfu,
                sessionType: session.sessionType,
            },
        }))
    );

    function handleDateClick(info) {
        console.log('Giorno cliccato:', info.dateStr);
    }

    function handleEventClick(info) {
        console.log('Appello cliccato:', info.event.id, info.event.extendedProps);
    }

    return (
        <div className="exam-calendar-container">
            <FullCalendar
                plugins={[dayGridPlugin, interactionPlugin, classicThemePlugin]}
                initialView="dayGridMonth"
                locale={itLocale}
                events={events}
                dateClick={handleDateClick}
                eventClick={handleEventClick}
            />
        </div>
    );
}

export default ExamCalendar;