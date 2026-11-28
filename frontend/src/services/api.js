const HOST = typeof window !== 'undefined' ? window.location.hostname : 'localhost';
export const API_BASE = import.meta.env.VITE_API_URL || `http://${HOST}:5000/api`;
export const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || `http://${HOST}:5000`;

export async function api(path, { method = 'GET', body, token } = {}) {
  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      ...(body ? { body: JSON.stringify(body) } : {})
    });
  } catch {
    throw new Error(`Cannot reach the LifeLink server at ${API_BASE}. Start the backend (cd backend && npm run dev) and make sure MongoDB is running.`);
  }
  const data = await res.json().catch(() => ({ message: 'Unexpected server response' }));
  if (!res.ok) throw new Error(data.message || 'Request failed');
  return data;
}
