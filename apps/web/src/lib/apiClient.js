import { firebaseAuth } from "./firebase";

const BASE_URL = import.meta.env.VITE_API_BASE_URL;

async function request(path, { method = "GET", body, forceRefreshToken = false } = {}) {
  const user = firebaseAuth.currentUser;
  const idToken = user ? await user.getIdToken(forceRefreshToken) : null;

  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(idToken ? { Authorization: `Bearer ${idToken}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  get: (path) => request(path),
  post: (path, body, opts) => request(path, { method: "POST", body, ...opts }),
  patch: (path, body) => request(path, { method: "PATCH", body }),
};
