// ============================================================================
// src/lib/api.ts
//
// A tiny helper that centralizes how the React frontend talks to our
// Node.js backend. Every other file calls the functions exported here
// instead of calling "fetch" directly - that way, things like "always send
// the login token" or "always point at the right base URL" only need to be
// written once.
// ============================================================================

// The backend's base URL, read from the frontend's .env file (see
// frontend/.env.example). Vite exposes any variable prefixed with
// "VITE_" on the special "import.meta.env" object.
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

// The key we use to save the login token in the browser's localStorage,
// so the user stays logged in even after refreshing the page.
const TOKEN_STORAGE_KEY = "animestore_token";

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setToken(token: string) {
  localStorage.setItem(TOKEN_STORAGE_KEY, token);
}

export function clearToken() {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
}

// A custom error type so calling code can show `error.message` directly
// in the UI (e.g. "Incorrect email or password.") and can also read
// field-specific validation errors when the backend sends them.
export class ApiError extends Error {
  status: number;
  details?: Record<string, string>;
  constructor(status: number, message: string, details?: Record<string, string>) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

/**
 * The one function that actually calls "fetch". Every request:
 *  - gets the API_URL prepended automatically
 *  - gets "Content-Type: application/json" automatically
 *  - gets "Authorization: Bearer <token>" attached automatically, IF the
 *    user is logged in
 *  - throws an ApiError (instead of just returning an error object) when
 *    the backend responds with success: false, so calling code can use a
 *    normal try/catch.
 */
async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getToken();

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });

  // Try to parse JSON even for error responses, since our backend always
  // sends a JSON body describing what went wrong.
  const body = await response.json().catch(() => null);

  if (!response.ok || !body?.success) {
    throw new ApiError(
      response.status,
      body?.message || "Something went wrong. Please try again.",
      body?.details
    );
  }

 // Replace this:
// return body.data as T;
return (body?.data !== undefined ? body.data : body) as T;
}

// Thin convenience wrappers so call sites read naturally, e.g.
// api.get("/products") or api.post("/cart", { productId, quantity })
export const api = {
  get: <T>(path: string) => request<T>(path, { method: "GET" }),
  post: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: "POST", body: body ? JSON.stringify(body) : undefined }),
  put: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: "PUT", body: body ? JSON.stringify(body) : undefined }),
  delete: <T>(path: string) => request<T>(path, { method: "DELETE" }),
};
