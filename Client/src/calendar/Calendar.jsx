import { useState, useEffect, useRef } from 'react';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/react/daygrid';
import classicThemePlugin from '@fullcalendar/react/themes/classic';
import itLocale from '@fullcalendar/react/locales/it';
import '@fullcalendar/react/skeleton.css';
import '@fullcalendar/react/themes/classic/theme.css';
import '@fullcalendar/react/themes/classic/palette.css';
import { getSelectedOption } from './CalendarAPI';
import Sidebar from './Sidebar';
import Header from './Header';
import './Calendar.css';

function ExamCalendar({ compact = false }) {

    const calendarRef = useRef(null);

    const [selectedOption, setSelectedOption] = useState(null);


    useEffect(() => {
        if (!compact) return;
        getSelectedOption().then(savedOption => {
            if (savedOption) {
                setSelectedOption(savedOption);
            }
        });
    }, [compact]);


    if (compact) {
        return <Sidebar selectedOption={selectedOption} compact />;
    }


    function handleSelectOption(option) {
        setSelectedOption(option);

        if (calendarRef.current && option.sessions.length > 0) {
            calendarRef.current.getApi().gotoDate(option.sessions[0].examDate);
        }
    }


    let examEvents = [];
    if (selectedOption) {
        examEvents = selectedOption.sessions.map(session => ({
            id: `exam-session-${session.id}`,
            title: `${session.examName} (${session.sessionType}) - ${session.cfu} CFU`,
            date: session.examDate,
            color: session.color,
            extendedProps: {
                isExam: true,
                examId: session.examId,
                cfu: session.cfu,
                sessionType: session.sessionType,
            },
        }));
    }

    const calendarEvents = [...examEvents];


    return (
        <div className="exam-calendar-layout">
            <Sidebar selectedOption={selectedOption} />

            <div className="exam-calendar-content">
                <Header
                    selectedOption={selectedOption}
                    onSelectOption={handleSelectOption}
                />

                <main className="exam-calendar-main" data-color-scheme="dark">
                    <FullCalendar
                        ref={calendarRef}
                        plugins={[dayGridPlugin, classicThemePlugin]}
                        initialView="dayGridMonth"
                        headerToolbar={{
                            start: 'title',
                            end: 'today prev,next',
                        }}
                        locale={itLocale}
                        height="100%"
                        events={calendarEvents}
                    />
                </main>
            </div>
        </div>
    );
}

export default ExamCalendar;
