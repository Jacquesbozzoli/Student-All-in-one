const API_BASE = "http://localhost:5000/api/exams";

/**
 * Retrieves all exams and their scheduled exam sessions for the authenticated user.
 *
 * @returns {Promise<Array<object> | null>}
 * Resolves to the array of exam objects, or `null` if the request fails.
 */
function getExams() {
    return fetch(API_BASE, {
        credentials: "include",
    })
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

/**
 * Creates a new university exam record for the current user.
 *
 * @param {string} name - Course or exam name.
 * @param {number | string} cfu - Credit weight (CFU) of the exam.
 * @param {string} color - Hex color string (e.g. `"#3b82f6"`) used to render the exam on the calendar.
 * @returns {Promise<object | null>} Resolves to the created exam object, or `null` on error.
 */
function addExam(name, cfu, color) {
    const newExam = {
        name,
        cfu: Number(cfu),
        color,
    };

    return fetch(API_BASE, {
        method: "POST",
        credentials: "include",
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

/**
 * Updates the metadata (name, CFU credits, and display color) of an existing exam.
 *
 * @param {number} examId - Identifier of the exam to modify.
 * @param {string} name - Updated exam name.
 * @param {number | string} cfu - Updated CFU credit value.
 * @param {string} color - Updated hex color code.
 * @returns {Promise<object | null>} Resolves to the updated exam object, or `null` on error.
 */
function editExam(examId, name, cfu, color) {
    const updatedExam = {
        name,
        cfu: Number(cfu),
        color,
    };

    return fetch(`${API_BASE}/${examId}`, {
        method: "PUT",
        credentials: "include",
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

/**
 * Permanently deletes an exam and all of its associated exam sessions.
 *
 * @param {number} examId - Identifier of the exam to delete.
 * @returns {Promise<boolean>} Resolves to `true` if deleted, otherwise `false`.
 */
function removeExam(examId) {
    return fetch(`${API_BASE}/${examId}`, {
        method: "DELETE",
        credentials: "include",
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

/**
 * Adds a new exam session date (appello) to the specified exam.
 *
 * @param {number} examId - Identifier of the parent exam.
 * @param {string} examDate - Session date in ISO `"YYYY-MM-DD"` format.
 * @param {string} sessionType - Assessment modality (e.g. `"Scritto"`, `"Orale"`, `"Tesina"`).
 * @returns {Promise<object | null>} Resolves to the created session object, or `null` on error.
 */
function addSession(examId, examDate, sessionType) {
    const newSession = {
        examDate,
        sessionType,
    };

    return fetch(`${API_BASE}/${examId}/sessions`, {
        method: "POST",
        credentials: "include",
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

/**
 * Updates the date and/or assessment type of an existing exam session.
 *
 * @param {number} sessionId - Identifier of the exam session to edit.
 * @param {string} examDate - Updated session date in ISO `"YYYY-MM-DD"` format.
 * @param {string} sessionType - Updated assessment type.
 * @returns {Promise<object | null>} Resolves to the updated session object, or `null` on error.
 */
function editSession(sessionId, examDate, sessionType) {
    const updatedSession = {
        examDate,
        sessionType,
    };

    return fetch(`${API_BASE}/sessions/${sessionId}`, {
        method: "PUT",
        credentials: "include",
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

/**
 * Deletes an individual exam session by its identifier.
 *
 * @param {number} sessionId - Identifier of the exam session to delete.
 * @returns {Promise<boolean>} Resolves to `true` if deleted, otherwise `false`.
 */
function removeSession(sessionId) {
    return fetch(`${API_BASE}/sessions/${sessionId}`, {
        method: "DELETE",
        credentials: "include",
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

/**
 * Requests the top 3 optimal exam session combinations from the backend backtracking optimizer
 * according to the user-configured preference weights.
 *
 * @param {number | string} finishEarly - Weight in `[0, 1]` favoring an earlier session end date.
 * @param {number | string} maxDistance - Weight in `[0, 1]` maximizing spacing between consecutive exams.
 * @param {number | string} hardExamsPriority - Weight in `[0, 1]` allocating more study days before high-CFU exams.
 * @returns {Promise<Array<object> | null>} Resolves to up to 3 ranked schedule options, or `null` on error.
 */
function optimizeSessions(finishEarly, maxDistance, hardExamsPriority) {
    const payload = {
        finish_early: Number(finishEarly),
        max_distance: Number(maxDistance),
        hard_exams_priority: Number(hardExamsPriority),
    };

    return fetch(`${API_BASE}/optimize`, {
        method: "POST",
        credentials: "include",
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

/**
 * Loads the user's previously saved schedule option and optimizer weights from the database.
 *
 * @returns {Promise<{id: number, finishEarly: number, maxDistance: number, hardExamsPriority: number, sessions: Array<object>} | null>}
 * Resolves to the saved option object, or `null` if none is stored or an error occurs.
 */
function getSelectedOption() {
    return fetch(`${API_BASE}/selected-option`, {
        credentials: "include",
    })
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

/**
 * Persists the user's active exam schedule option and slider weights on the server.
 *
 * @param {number | string} finishEarly - Active weight for finishing the exam session early.
 * @param {number | string} maxDistance - Active weight for spacing consecutive exams.
 * @param {number | string} hardExamsPriority - Active weight for prioritizing high-CFU exams.
 * @param {Array<object>} sessions - List of exam session objects belonging to the chosen schedule.
 * @returns {Promise<object | null>} Resolves to the persisted option record, or `null` on failure.
 */
function saveSelectedOption(finishEarly, maxDistance, hardExamsPriority, sessions) {
    const payload = {
        finishEarly: Number(finishEarly),
        maxDistance: Number(maxDistance),
        hardExamsPriority: Number(hardExamsPriority),
        sessions,
    };

    return fetch(`${API_BASE}/selected-option`, {
        method: "PUT",
        credentials: "include",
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
