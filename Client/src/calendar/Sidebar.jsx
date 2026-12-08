import { useState, useEffect } from 'react';
import {
    getExams,
    addExam,
    editExam,
    removeExam,
    addSession,
    editSession,
    removeSession,
} from './CalendarAPI';

const SESSION_TYPES = ["Scritto", "Orale", "Tesina"];


function getDaysLeft(dateStr) {
    const [year, month, day] = dateStr.split('-').map(Number);
    const examDate = new Date(year, month - 1, day);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return Math.round((examDate - today) / (1000 * 60 * 60 * 24));
}

function formatCountdown(days) {
    if (days === 0) {
        return "Oggi";
    }
    if (days === 1) {
        return "Domani";
    }
    return `-${days} gg`;
}

function getCountdownBadgeClass(days) {
    if (days <= 7) {
        return "countdown-badge urgent";
    }
    return "countdown-badge";
}

function formatItalianDate(dateStr) {
    if (!dateStr) {
        return "gg/mm/aaaa";
    }
    const [year, month, day] = dateStr.split("-");
    return `${day}/${month}/${year}`;
}

function openDatePicker(event) {
    if (event.currentTarget.showPicker) {
        event.currentTarget.showPicker();
    }
}


function Sidebar({ selectedOption, compact = false }) {

    const [exams, setExams] = useState([]);

    const [showAddExam, setShowAddExam] = useState(false);
    const [examName, setExamName] = useState("");
    const [examCfu, setExamCfu] = useState(6);
    const [examColor, setExamColor] = useState("#3b82f6");

    const [editingExamId, setEditingExamId] = useState(null);
    const [editExamName, setEditExamName] = useState("");
    const [editExamCfu, setEditExamCfu] = useState(6);
    const [editExamColor, setEditExamColor] = useState("#3b82f6");

    const [activeExamId, setActiveExamId] = useState(null);
    const [sessionDate, setSessionDate] = useState("");
    const [sessionType, setSessionType] = useState("Scritto");

    const [editingSessionId, setEditingSessionId] = useState(null);
    const [editSessionDate, setEditSessionDate] = useState("");
    const [editSessionType, setEditSessionType] = useState("Scritto");


    useEffect(() => {
        if (compact) return;
        getExams()
        .then(data => {
            if (data) {
                setExams(data);
            }
        });
    }, [compact]);


    // --- HANDLER ESAMI ---

    function handleAddExam() {
        if (!examName.trim()) {
            return;
        }

        addExam(examName.trim(), Number(examCfu), examColor)
        .then(savedExam => {
            if (savedExam) {
                setExams(prevExams => [...prevExams, savedExam]);
                setExamName("");
                setExamCfu(6);
                setExamColor("#3b82f6");
                setShowAddExam(false);
            }
        });
    }

    function handleRemoveExam(examId) {
        removeExam(examId)
        .then(ok => {
            if (ok) {
                setExams(prevExams => prevExams.filter(e => e.id !== examId));
            }
        });
    }

    function startEditingExam(exam) {
        setEditingExamId(exam.id);
        setEditExamName(exam.name);
        setEditExamCfu(exam.cfu);
        setEditExamColor(exam.color);
    }

    function saveEditExam(examId) {
        if (!editExamName.trim()) {
            return;
        }

        editExam(examId, editExamName.trim(), Number(editExamCfu), editExamColor)
        .then(savedExam => {
            if (savedExam) {
                setExams(prevExams => prevExams.map(exam => {
                    if (exam.id === savedExam.id) {
                        return savedExam;
                    }
                    return exam;
                }));
                setEditingExamId(null);
            }
        });
    }


    // --- HANDLER APPELLI ---

    function handleAddSession(examId) {
        if (!sessionDate) {
            return;
        }

        addSession(examId, sessionDate, sessionType)
        .then(savedSession => {
            if (savedSession) {
                setExams(prevExams => prevExams.map(exam => {
                    if (exam.id !== examId) {
                        return exam;
                    }
                    const updatedSessions = [...exam.sessions, savedSession];
                    updatedSessions.sort((a, b) => a.examDate.localeCompare(b.examDate));
                    return { ...exam, sessions: updatedSessions };
                }));

                setSessionDate("");
                setSessionType("Scritto");
                setActiveExamId(null);
            }
        });
    }

    function handleRemoveSession(examId, sessionId) {
        removeSession(sessionId)
        .then(ok => {
            if (ok) {
                setExams(prevExams => prevExams.map(exam => {
                    if (exam.id !== examId) {
                        return exam;
                    }
                    const updatedSessions = exam.sessions.filter(s => s.id !== sessionId);
                    return { ...exam, sessions: updatedSessions };
                }));
            }
        });
    }

    function startEditingSession(session) {
        setEditingSessionId(session.id);
        setEditSessionDate(session.examDate);
        setEditSessionType(session.sessionType);
    }

    function saveEditSession(sessionId) {
        if (!editSessionDate) {
            return;
        }

        editSession(sessionId, editSessionDate, editSessionType)
        .then(savedSession => {
            if (savedSession) {
                setExams(prevExams => prevExams.map(exam => {
                    if (exam.id !== savedSession.examId) {
                        return exam;
                    }
                    const updatedSessions = exam.sessions
                        .map(s => {
                            if (s.id === savedSession.id) {
                                return savedSession;
                            }
                            return s;
                        })
                        .sort((a, b) => a.examDate.localeCompare(b.examDate));

                    return { ...exam, sessions: updatedSessions };
                }));

                setEditingSessionId(null);
            }
        });
    }


    // Prossimi 3 appelli dell'opzione selezionata nell'header
    let upcomingSessions = [];
    if (selectedOption) {
        upcomingSessions = selectedOption.sessions
            .map(session => ({
                id: session.id,
                examName: session.examName,
                examColor: session.color,
                examDate: session.examDate,
                sessionType: session.sessionType,
                daysLeft: getDaysLeft(session.examDate),
            }))
            .filter(item => item.daysLeft >= 0)
            .sort((a, b) => a.examDate.localeCompare(b.examDate))
            .slice(0, 3);
    }


    const countdownContent = (
        <>
            {!selectedOption && (
                <p className="sidebar-empty">
                    Calcola e seleziona una combinazione per vedere i prossimi appelli
                </p>
            )}

            {selectedOption && upcomingSessions.length === 0 && (
                <p className="sidebar-empty">Nessun appello imminente</p>
            )}

            <div className="countdown-list">
                {upcomingSessions.map(item => (
                    <div key={item.id} className="countdown-card">
                        <div className="countdown-info">
                            <span
                                className="exam-color-dot"
                                style={{ backgroundColor: item.examColor }}
                            ></span>
                            <div className="countdown-text">
                                <span className="countdown-exam-name">{item.examName}</span>
                                <span className="countdown-meta">
                                    {item.sessionType} · {formatItalianDate(item.examDate)}
                                </span>
                            </div>
                        </div>
                        <span className={getCountdownBadgeClass(item.daysLeft)}>
                            {formatCountdown(item.daysLeft)}
                        </span>
                    </div>
                ))}
            </div>
        </>
    );

    if (compact) {
        return <div className="sidebar-block">{countdownContent}</div>;
    }

    return (
        <aside className="calendar-sidebar">

            {/* 1. Countdown agli esami più vicini */}
            <div className="sidebar-block countdown-section">
                <h2 className="sidebar-title">Prossimi appelli</h2>
                {countdownContent}
            </div>

            {/* 2. Lista esami e appelli */}
            <div className="sidebar-block exams-section">
                <div className="sidebar-header-row">
                    <h2 className="sidebar-title">Esami e appelli</h2>
                    <button className="btn-add-exam" onClick={() => setShowAddExam(true)}>
                        + Aggiungi esame
                    </button>
                </div>

                {showAddExam && (
                    <form
                        className="sidebar-form"
                        onSubmit={e => {
                            e.preventDefault();
                            handleAddExam();
                        }}
                    >
                        <input
                            type="text"
                            placeholder="Nome esame..."
                            value={examName}
                            onChange={e => setExamName(e.target.value)}
                            autoFocus
                        />
                        <div className="sidebar-form-row">
                            <label className="sidebar-field">
                                <span>CFU</span>
                                <input
                                    type="number"
                                    min="1"
                                    max="30"
                                    value={examCfu}
                                    onChange={e => setExamCfu(e.target.value)}
                                />
                            </label>
                            <label className="sidebar-field color-field">
                                <span>Colore</span>
                                <input
                                    type="color"
                                    value={examColor}
                                    onChange={e => setExamColor(e.target.value)}
                                />
                            </label>
                        </div>
                        <div className="sidebar-form-actions">
                            <button type="submit" className="btn-primary">
                                Salva
                            </button>
                            <button type="button" className="btn-secondary" onClick={() => setShowAddExam(false)}>
                                Annulla
                            </button>
                        </div>
                    </form>
                )}

                {exams.length === 0 && (
                    <p className="sidebar-empty">Nessun esame inserito</p>
                )}

                <div className="exam-list">
                    {exams.map(exam => (
                        <div
                            key={exam.id}
                            className="exam-card"
                            style={{ borderLeftColor: exam.color }}
                        >
                            {/* Intestazione esame (Modifica / Lettura) */}
                            {editingExamId === exam.id ? (
                                <form
                                    className="sidebar-form compact"
                                    onSubmit={e => {
                                        e.preventDefault();
                                        saveEditExam(exam.id);
                                    }}
                                >
                                    <input
                                        type="text"
                                        value={editExamName}
                                        onChange={e => setEditExamName(e.target.value)}
                                        autoFocus
                                    />
                                    <div className="sidebar-form-row">
                                        <label className="sidebar-field">
                                            <span>CFU</span>
                                            <input
                                                type="number"
                                                min="1"
                                                max="30"
                                                value={editExamCfu}
                                                onChange={e => setEditExamCfu(e.target.value)}
                                            />
                                        </label>
                                        <label className="sidebar-field color-field">
                                            <span>Colore</span>
                                            <input
                                                type="color"
                                                value={editExamColor}
                                                onChange={e => setEditExamColor(e.target.value)}
                                            />
                                        </label>
                                    </div>
                                    <div className="sidebar-form-actions">
                                        <button type="submit" className="btn-primary">
                                            Salva
                                        </button>
                                        <button type="button" className="btn-secondary" onClick={() => setEditingExamId(null)}>
                                            Annulla
                                        </button>
                                    </div>
                                </form>
                            ) : (
                                <div className="exam-card-header">
                                    <div className="exam-card-title-group">
                                        <h3 className="exam-card-name">{exam.name}</h3>
                                        <span className="exam-cfu-badge">{exam.cfu} CFU</span>
                                    </div>
                                    <div className="item-actions">
                                        <button onClick={() => startEditingExam(exam)}>Modifica</button>
                                        <button className="danger" onClick={() => handleRemoveExam(exam.id)}>
                                            Elimina
                                        </button>
                                    </div>
                                </div>
                            )}

                            {/* Lista degli appelli dell'esame */}
                            <div className="session-list">
                                {exam.sessions.map(session => (
                                    <div key={session.id}>
                                        {editingSessionId === session.id ? (
                                            <form
                                                className="sidebar-form compact"
                                                onSubmit={e => {
                                                    e.preventDefault();
                                                    saveEditSession(session.id);
                                                }}
                                            >
                                                <div className="date-picker-it">
                                                    <span className={editSessionDate ? "" : "placeholder"}>
                                                        {formatItalianDate(editSessionDate)}
                                                    </span>
                                                    <input
                                                        type="date"
                                                        value={editSessionDate}
                                                        onClick={openDatePicker}
                                                        onChange={e => setEditSessionDate(e.target.value)}
                                                        autoFocus
                                                    />
                                                </div>
                                                <select
                                                    value={editSessionType}
                                                    onChange={e => setEditSessionType(e.target.value)}
                                                >
                                                    {SESSION_TYPES.map(type => (
                                                        <option key={type} value={type}>{type}</option>
                                                    ))}
                                                </select>
                                                <div className="sidebar-form-actions">
                                                    <button type="submit" className="btn-primary">
                                                        Salva
                                                    </button>
                                                    <button type="button" className="btn-secondary" onClick={() => setEditingSessionId(null)}>
                                                        Annulla
                                                    </button>
                                                </div>
                                            </form>
                                        ) : (
                                            <div className="session-row">
                                                <div className="session-info">
                                                    <span className="session-date">{formatItalianDate(session.examDate)}</span>
                                                    <span className="session-type">{session.sessionType}</span>
                                                </div>
                                                <div className="item-actions">
                                                    <button onClick={() => startEditingSession(session)}>
                                                        Modifica
                                                    </button>
                                                    <button
                                                        className="danger"
                                                        onClick={() => handleRemoveSession(exam.id, session.id)}
                                                    >
                                                        Elimina
                                                    </button>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>

                            {/* Form "Aggiungi appello" a comparsa */}
                            {activeExamId === exam.id ? (
                                <form
                                    className="sidebar-form compact"
                                    onSubmit={e => {
                                        e.preventDefault();
                                        handleAddSession(exam.id);
                                    }}
                                >
                                    <div className="date-picker-it">
                                        <span className={sessionDate ? "" : "placeholder"}>
                                            {formatItalianDate(sessionDate)}
                                        </span>
                                        <input
                                            type="date"
                                            value={sessionDate}
                                            onClick={openDatePicker}
                                            onChange={e => setSessionDate(e.target.value)}
                                            autoFocus
                                        />
                                    </div>
                                    <select
                                        value={sessionType}
                                        onChange={e => setSessionType(e.target.value)}
                                    >
                                        {SESSION_TYPES.map(type => (
                                            <option key={type} value={type}>{type}</option>
                                        ))}
                                    </select>
                                    <div className="sidebar-form-actions">
                                        <button type="submit" className="btn-primary">
                                            Conferma
                                        </button>
                                        <button type="button" className="btn-secondary" onClick={() => setActiveExamId(null)}>
                                            Annulla
                                        </button>
                                    </div>
                                </form>
                            ) : (
                                <button
                                    className="btn-add-session"
                                    onClick={() => setActiveExamId(exam.id)}
                                >
                                    + Aggiungi appello
                                </button>
                            )}
                        </div>
                    ))}
                </div>
            </div>

        </aside>
    );
}

export default Sidebar;
