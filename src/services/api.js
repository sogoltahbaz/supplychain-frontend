const API_BASE = process.env.REACT_APP_API_BASE || "http://localhost:4000";

export async function apiFetch(path, options = {}) {
  const r = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options,
  });
  const out = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(out?.error || "Request failed");
  return out;
}
