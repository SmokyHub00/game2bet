// Central API configuration.
// In production, set the VITE_API_URL environment variable to your backend URL.
// In local development, it falls back to http://localhost:8000.
export const API_BASE_URL: string =
  import.meta.env.VITE_API_URL || 'http://localhost:8000';
