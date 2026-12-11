export const STORAGE_KEYS = {
    THEME: 'church-app.theme',
    ACCENT: 'church-app.accent',
    LANGUAGE: 'church-app.language',
    MOCK_DB: 'church-app.mock-db',
} as const;

/** Session keys kept as they were, so users stay logged in after the update. */
export const SESSION_KEYS = {
    CURRENT_USER: 'currentUser',
    AUTH_TOKEN: 'authToken',
} as const;
