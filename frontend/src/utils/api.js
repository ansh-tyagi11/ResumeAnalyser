// In local development, the Vite app and API run on separate ports. In
// production set VITE_API_URL when the API has its own origin; leave it empty
// when a reverse proxy serves /api from the frontend origin.
const defaultApiUrl = import.meta.env.DEV ? 'http://localhost:3000' : '';
export const API_URL = (import.meta.env.VITE_API_URL || defaultApiUrl).replace(/\/$/, '');
