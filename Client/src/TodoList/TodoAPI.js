const API_BASE = "http://localhost:5000/api/todos";

/**
 * Fetches all to-do sections and their priority-sorted tasks for the authenticated user.
 *
 * @returns {Promise<Array<{id: number, sectionTitle: string, tasks: Array<object>}> | null>}
 * Resolves to the list of sections, or `null` if the network request fails.
 */
function getTodos() {
    return fetch(`${API_BASE}/sections`, {
        credentials: "include",
    })
        .then(response => {
            if (!response.ok) {
                throw new Error("Error in todos loading");
            }
            return response.json();
        })
        .then(todos => {
            return todos;
        })
        .catch(error => {
            console.error("Errore:", error);
            return null;
        });
}

/**
 * Creates a new task inside the specified section on the backend.
 *
 * @param {number} sectionId - Identifier of the target section.
 * @param {string} taskText - Description text of the task.
 * @param {number} taskPriority - Numeric priority level (`1` = Low, `2` = Medium, `3` = High).
 * @returns {Promise<{id: number, taskText: string, taskPriority: number, sectionId: number} | null>}
 * Resolves to the persisted task object, or `null` on failure.
 */
function addTask(sectionId, taskText, taskPriority) {
    const new_task = {
        taskText: taskText,
        taskPriority: taskPriority,
    };

    return fetch(`${API_BASE}/sections/${sectionId}/tasks`, {
        method: "POST",
        credentials: "include",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify(new_task),
    })
        .then(response => {
            if (!response.ok) {
                throw new Error("Errore nella risposta del server");
            }
            return response.json();
        })
        .then(savedTask => {
            return savedTask;
        })
        .catch(error => {
            console.error("Failed to add the new task", error);
            return null;
        });
}

/**
 * Creates a new empty to-do section for the authenticated user.
 *
 * @param {string} sectionTitle - Display title of the new section.
 * @returns {Promise<{id: number, sectionTitle: string, tasks: Array<object>} | null>}
 * Resolves to the newly created section object, or `null` on failure.
 */
function addSection(sectionTitle) {
    const new_section = {
        sectionTitle: sectionTitle,
    };

    return fetch(`${API_BASE}/sections`, {
        method: "POST",
        credentials: "include",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify(new_section),
    })
        .then(response => {
            if (!response.ok) {
                throw new Error("Errore nella risposta del server");
            }
            return response.json();
        })
        .then(savedSection => {
            return savedSection;
        })
        .catch(error => {
            console.error("Failed to add the new section", error);
            return null;
        });
}

/**
 * Deletes a to-do section and all of its associated tasks from the database.
 *
 * @param {number} sectionId - Identifier of the section to delete.
 * @returns {Promise<boolean>} Resolves to `true` if deletion succeeded, otherwise `false`.
 */
function removeSection(sectionId) {
    return fetch(`${API_BASE}/sections/${sectionId}`, {
        method: "DELETE",
        credentials: "include",
    })
        .then(response => {
            if (!response.ok) {
                throw new Error("Errore nella risposta del server");
            }
            return true;
        })
        .catch(error => {
            console.error("Failed to remove the section", error);
            return false;
        });
}

/**
 * Deletes a single task by its unique identifier.
 *
 * @param {number} taskId - Identifier of the task to remove.
 * @returns {Promise<boolean>} Resolves to `true` if the task was removed, otherwise `false`.
 */
function removeTask(taskId) {
    return fetch(`${API_BASE}/tasks/${taskId}`, {
        method: "DELETE",
        credentials: "include",
    })
        .then(response => {
            if (!response.ok) {
                throw new Error("Errore nella risposta del server");
            }
            return true;
        })
        .catch(error => {
            console.error("Failed to remove the task", error);
            return false;
        });
}

/**
 * Updates the text and priority of an existing task.
 *
 * @param {number} taskId - Identifier of the task to update.
 * @param {string} taskText - Updated task description.
 * @param {number} taskPriority - Updated numeric priority (`1`, `2`, or `3`).
 * @returns {Promise<{id: number, taskText: string, taskPriority: number, sectionId: number} | null>}
 * Resolves to the updated task object, or `null` if the update fails.
 */
function editTask(taskId, taskText, taskPriority) {
    const new_task = {
        taskText: taskText,
        taskPriority: taskPriority,
    };

    return fetch(`${API_BASE}/tasks/${taskId}`, {
        method: "PUT",
        credentials: "include",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify(new_task),
    })
        .then(response => {
            if (!response.ok) {
                throw new Error("Errore nella risposta del server");
            }
            return response.json();
        })
        .then(savedTask => {
            return savedTask;
        })
        .catch(error => {
            console.error("Failed to edit the task", error);
            return null;
        });
}

/**
 * Updates the display title of an existing to-do section.
 *
 * @param {number} sectionId - Identifier of the section to rename.
 * @param {string} sectionTitle - Updated section title.
 * @returns {Promise<{id: number, sectionTitle: string, tasks: Array<object>} | null>}
 * Resolves to the updated section object, or `null` if the update fails.
 */
function editSection(sectionId, sectionTitle) {
    return fetch(`${API_BASE}/sections/${sectionId}`, {
        method: "PUT",
        credentials: "include",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify({ sectionTitle }),
    })
        .then(response => {
            if (!response.ok) {
                throw new Error("Errore nella risposta del server");
            }
            return response.json();
        })
        .then(savedSection => {
            return savedSection;
        })
        .catch(error => {
            console.error("Failed to edit the section", error);
            return null;
        });
}

export { getTodos, addTask, addSection, editSection, removeSection, removeTask, editTask };
