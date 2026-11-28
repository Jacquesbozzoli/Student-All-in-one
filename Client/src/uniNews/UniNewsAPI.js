const API_BASE = "http://localhost:5000/api/uni-news";

/**
 * Parses a fetch `Response` into a normalized `{ data, error }` result,
 * preserving backend `{ error: "..." }` messages on non-2xx statuses.
 *
 * @param {Response} response - Fetch response object returned by the server.
 * @param {string} fallbackError - Default message used when the body provides no `error` string.
 * @returns {Promise<{data: object | null, error: string | null}>} Normalized response wrapper.
 */
function parseJsonResponse(response, fallbackError) {
    return response
        .json()
        .catch(() => ({}))
        .then(body => {
            if (!response.ok) {
                return { data: null, error: body.error || fallbackError };
            }
            return { data: body, error: null };
        });
}

/**
 * Retrieves the authenticated user's cached university news items, configured source URL,
 * and last-updated UTC timestamp from the database without triggering a new scrape.
 *
 * @returns {Promise<{data: {newsUrl: string | null, updatedAt: string | null, items: Array<object>} | null, error: string | null}>}
 * Resolves to `{ data, error }`.
 */
function getUniNews() {
    return fetch(API_BASE, {
        credentials: "include",
    })
        .then(response => parseJsonResponse(response, "Errore nel caricamento delle notizie"))
        .catch(error => {
            console.error("Failed to load university news:", error);
            return { data: null, error: "Impossibile contattare il server" };
        });
}

/**
 * Scrapes the specified university webpage via the backend Groq pipeline, replaces
 * the user's cached news items in the database, and returns the updated news feed.
 *
 * @param {string} url - Public HTTP(S) URL of the university notices/news page.
 * @returns {Promise<{data: {newsUrl: string | null, updatedAt: string | null, items: Array<object>} | null, error: string | null}>}
 * Resolves to `{ data, error }` with either the refreshed payload or the server's error message.
 */
function refreshUniNews(url) {
    return fetch(`${API_BASE}/refresh`, {
        method: "POST",
        credentials: "include",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify({ url }),
    })
        .then(response => parseJsonResponse(response, "Errore durante l'aggiornamento delle notizie"))
        .catch(error => {
            console.error("Failed to refresh university news:", error);
            return { data: null, error: "Impossibile contattare il server" };
        });
}

export { getUniNews, refreshUniNews };
