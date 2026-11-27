const API_BASE = "http://localhost:5000/api/google-calendar";

/**
 * Fetches events from the authenticated user's primary Google Calendar within an optional ISO date range.
 *
 * @param {string} [start] - Inclusive lower bound in ISO 8601 / RFC3339 format.
 * @param {string} [end] - Exclusive upper bound in ISO 8601 / RFC3339 format.
 * @returns {Promise<Array<{id: string, title: string, start: string, end: string, allDay: boolean}> | null>}
 * Resolves to an array of FullCalendar-compatible event objects, or `null` on error.
 */
function getGoogleEvents(start, end) {
    const params = new URLSearchParams();
    if (start) params.set("start", start);
    if (end) params.set("end", end);

    const query = params.toString();
    const url = query ? `${API_BASE}/events?${query}` : `${API_BASE}/events`;

    return fetch(url, {
        credentials: "include",
    })
        .then(response => {
            if (!response.ok) {
                throw new Error("Errore nel caricamento di Google Calendar");
            }
            return response.json();
        })
        .then(events => {
            return events;
        })
        .catch(error => {
            console.error("Failed to fetch Google Calendar events:", error);
            return null;
        });
}

/**
 * Exports all exam sessions from the user's currently saved schedule option to their primary Google Calendar.
 * Uses deterministic event IDs on the server to prevent duplicate calendar entries on repeated syncs.
 *
 * @returns {Promise<{result: {created: number, total: number} | null, error: string | null}>}
 * Resolves to `{ result, error }` reporting how many new events were created or an error message.
 */
function syncOptionToGoogle() {
    return fetch(`${API_BASE}/sync`, {
        method: "POST",
        credentials: "include",
    })
        .then(response =>
            response.json().then(data => ({
                ok: response.ok,
                data,
            }))
        )
        .then(result => {
            if (!result.ok) {
                return { result: null, error: result.data.error || "Errore nell'esportazione" };
            }
            return { result: result.data, error: null };
        })
        .catch(error => {
            console.error("Failed to sync with Google Calendar:", error);
            return { result: null, error: "Impossibile contattare il server" };
        });
}

export { getGoogleEvents, syncOptionToGoogle };
