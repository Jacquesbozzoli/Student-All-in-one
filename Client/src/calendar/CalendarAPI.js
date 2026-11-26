const API_BASE = "http://localhost:5000/api/exams";

function getExams() {
    return fetch(API_BASE)
        .then(response => {
            if (!response.ok) {
                throw new Error("Errore nel caricamento degli esami");
            }
            return response.json();
        })
        .catch(error => {
            console.error("Failed to load exams:", error);
            return null;
        });
}

function addExam(name, cfu, color) {
    const newExam = {
        name,
        cfu: Number(cfu),
        color,
    };

    return fetch(API_BASE, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify(newExam),
    })
        .then(response => {
            if (!response.ok) {
                throw new Error("Errore nella creazione dell'esame");
            }
            return response.json();
        })
        .catch(error => {
            console.error("Failed to add the new exam:", error);
            return null;
        });
}

function editExam(examId, name, cfu, color) {
    const updatedExam = {
        name,
        cfu: Number(cfu),
        color,
    };

    return fetch(`${API_BASE}/${examId}`, {
        method: "PUT",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify(updatedExam),
    })
        .then(response => {
            if (!response.ok) {
                throw new Error("Errore nella modifica dell'esame");
            }
            return response.json();
        })
        .catch(error => {
            console.error("Failed to edit the exam:", error);
            return null;
        });
}

function removeExam(examId) {
    return fetch(`${API_BASE}/${examId}`, {
        method: "DELETE",
    })
        .then(response => {
            if (!response.ok) {
                throw new Error("Errore nell'eliminazione dell'esame");
            }
            return true;
        })
        .catch(error => {
            console.error("Failed to remove the exam:", error);
            return false;
        });
}

function addSession(examId, examDate, sessionType) {
    const newSession = {
        examDate,
        sessionType,
    };

    return fetch(`${API_BASE}/${examId}/sessions`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify(newSession),
    })
        .then(response => {
            if (!response.ok) {
                throw new Error("Errore nella creazione dell'appello");
            }
            return response.json();
        })
        .catch(error => {
            console.error("Failed to add the new session:", error);
            return null;
        });
}

function editSession(sessionId, examDate, sessionType) {
    const updatedSession = {
        examDate,
        sessionType,
    };

    return fetch(`${API_BASE}/sessions/${sessionId}`, {
        method: "PUT",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify(updatedSession),
    })
        .then(response => {
            if (!response.ok) {
                throw new Error("Errore nella modifica dell'appello");
            }
            return response.json();
        })
        .catch(error => {
            console.error("Failed to edit the session:", error);
            return null;
        });
}

function removeSession(sessionId) {
    return fetch(`${API_BASE}/sessions/${sessionId}`, {
        method: "DELETE",
    })
        .then(response => {
            if (!response.ok) {
                throw new Error("Errore nell'eliminazione dell'appello");
            }
            return true;
        })
        .catch(error => {
            console.error("Failed to remove the session:", error);
            return false;
        });
}

function optimizeSessions(finishEarly, maxDistance, hardExamsPriority) {
    const payload = {
        finish_early: Number(finishEarly),
        max_distance: Number(maxDistance),
        hard_exams_priority: Number(hardExamsPriority),
    };

    return fetch(`${API_BASE}/optimize`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
    })
        .then(response => {
            if (!response.ok) {
                throw new Error("Errore nel calcolo delle combinazioni");
            }
            return response.json();
        })
        .then(data => {
            return data.options;
        })
        .catch(error => {
            console.error("Failed to optimize sessions:", error);
            return null;
        });
}

function getSelectedOption() {
    return fetch(`${API_BASE}/selected-option`)
        .then(response => {
            if (!response.ok) {
                throw new Error("Errore nel caricamento dell'opzione salvata");
            }
            return response.json();
        })
        .then(savedOption => {
            return savedOption;
        })
        .catch(error => {
            console.error("Failed to load selected option:", error);
            return null;
        });
}

function saveSelectedOption(finishEarly, maxDistance, hardExamsPriority, sessions) {
    const payload = {
        finishEarly: Number(finishEarly),
        maxDistance: Number(maxDistance),
        hardExamsPriority: Number(hardExamsPriority),
        sessions,
    };

    return fetch(`${API_BASE}/selected-option`, {
        method: "PUT",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
    })
        .then(response => {
            if (!response.ok) {
                throw new Error("Errore nel salvataggio dell'opzione scelta");
            }
            return response.json();
        })
        .then(savedOption => {
            return savedOption;
        })
        .catch(error => {
            console.error("Failed to save selected option:", error);
            return null;
        });
}

export {
    getExams,
    addExam,
    editExam,
    removeExam,
    addSession,
    editSession,
    removeSession,
    optimizeSessions,
    getSelectedOption,
    saveSelectedOption,
};
