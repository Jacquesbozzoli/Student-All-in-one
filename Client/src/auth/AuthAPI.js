const API_BASE = "http://localhost:5000/api/auth";
const GOOGLE_LOGIN_URL = `${API_BASE}/google/login`;

/**
 * Retrieves the currently authenticated user's profile using the active session cookie.
 *
 * @returns {Promise<{id: number, email: string, username: string | null, googleConnected: boolean} | null>}
 * Resolves to the authenticated user object, or `null` if no valid session exists.
 */
function getMe() {
    return fetch(`${API_BASE}/me`, {
        credentials: "include",
    })
        .then(response => {
            if (!response.ok) {
                return null;
            }
            return response.json();
        })
        .catch(error => {
            console.error("Failed to check session:", error);
            return null;
        });
}

/**
 * Internal helper that sends an authentication payload to the given endpoint
 * and establishes a session cookie upon success.
 *
 * @param {string} endpoint - Target auth route (`"login"` or `"register"`).
 * @param {object} payload - Request body credentials (`email`, `password`, and optional `username`).
 * @returns {Promise<{user: object | null, error: string | null}>}
 * Resolves to an object containing either the authenticated `user` or a human-readable `error`.
 */
function sendAuthRequest(endpoint, payload) {
    return fetch(`${API_BASE}/${endpoint}`, {
        method: "POST",
        credentials: "include",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
    })
        .then(response =>
            response.json().then(data => ({
                ok: response.ok,
                data,
            }))
        )
        .then(result => {
            if (!result.ok) {
                return { user: null, error: result.data.error || "Errore di autenticazione" };
            }
            return { user: result.data, error: null };
        })
        .catch(error => {
            console.error("Auth request failed:", error);
            return { user: null, error: "Impossibile contattare il server" };
        });
}

/**
 * Authenticates an existing user with email and password and starts a server session.
 *
 * @param {string} email - Registered email address.
 * @param {string} password - Account password.
 * @returns {Promise<{user: object | null, error: string | null}>}
 * Resolves to `{ user, error }` indicating the outcome of the login attempt.
 */
function login(email, password) {
    return sendAuthRequest("login", { email, password });
}

/**
 * Registers a new user account with email, password, and chosen username, signing them in.
 *
 * @param {string} email - Email address for the new account.
 * @param {string} password - Password for the new account (minimum 8 characters).
 * @param {string} username - Display username chosen by the user.
 * @returns {Promise<{user: object | null, error: string | null}>}
 * Resolves to `{ user, error }` with the newly created user or a validation error message.
 */
function register(email, password, username) {
    return sendAuthRequest("register", { email, password, username });
}

/**
 * Updates the display username of the currently authenticated user.
 *
 * @param {string} username - New display username to save.
 * @returns {Promise<{user: object | null, error: string | null}>}
 * Resolves to `{ user, error }` with the updated user profile or a validation error message.
 */
function updateUsername(username) {
    return fetch(`${API_BASE}/me`, {
        method: "PUT",
        credentials: "include",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify({ username }),
    })
        .then(response =>
            response.json().then(data => ({
                ok: response.ok,
                data,
            }))
        )
        .then(result => {
            if (!result.ok) {
                return { user: null, error: result.data.error || "Errore nel salvataggio" };
            }
            return { user: result.data, error: null };
        })
        .catch(error => {
            console.error("Failed to update username:", error);
            return { user: null, error: "Impossibile contattare il server" };
        });
}

/**
 * Terminates the current user session on the server and clears the session cookie.
 *
 * @returns {Promise<boolean>} Resolves to `true` if logout succeeded, otherwise `false`.
 */
function logout() {
    return fetch(`${API_BASE}/logout`, {
        method: "POST",
        credentials: "include",
    })
        .then(response => response.ok)
        .catch(error => {
            console.error("Logout failed:", error);
            return false;
        });
}

/**
 * Disconnects the linked Google account and removes stored OAuth tokens on the server.
 *
 * @returns {Promise<{user: object | null, error: string | null}>}
 * Resolves to `{ user, error }` with the updated user profile or an error message.
 */
function disconnectGoogle() {
    return fetch(`${API_BASE}/google/disconnect`, {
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
                return { user: null, error: result.data.error || "Errore nello scollegamento" };
            }
            return { user: result.data, error: null };
        })
        .catch(error => {
            console.error("Failed to disconnect Google:", error);
            return { user: null, error: "Impossibile contattare il server" };
        });
}

export { getMe, login, register, updateUsername, disconnectGoogle, logout, GOOGLE_LOGIN_URL };
