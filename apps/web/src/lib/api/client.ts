import { API_V1_PREFIX, env } from "@/lib/config/env";

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status?: number,
    /** Per-field messages parsed from FastAPI validation errors. */
    public readonly fieldErrors: Record<string, string> = {},
    public readonly cause?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

interface RequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  query?: Record<string, string | number | undefined | null>;
  timeoutMs?: number;
  /** Internal: prevents refresh/retry loops. */
  skipRefresh?: boolean;
}

/* --- Session plumbing --------------------------------------------------------
   Auth tokens live in HttpOnly cookies the browser manages; JS never sees them.
   The only secret JS holds is the CSRF token (memory only), echoed in a header. */
let csrfToken: string | null = null;
let refreshInFlight: Promise<boolean> | null = null;
let onSessionLost: (() => void) | null = null;

export const setCsrfToken = (token: string | null) => { csrfToken = token || null; };
export const setSessionLostHandler = (fn: (() => void) | null) => { onSessionLost = fn; };

const AUTH_PATHS = ["/auth/login", "/auth/register", "/auth/refresh", "/auth/logout", "/auth/csrf"];

function parseError(status: number, payload: unknown): ApiError {
  const detail = (payload as { detail?: unknown } | null)?.detail;
  if (typeof detail === "string") return new ApiError(detail, status);
  if (Array.isArray(detail)) {
    const fieldErrors: Record<string, string> = {};
    for (const item of detail as { loc?: (string | number)[]; msg?: string }[]) {
      const field = String(item.loc?.[item.loc.length - 1] ?? "form");
      fieldErrors[field] ??= (item.msg ?? "Invalid value").replace(/^Value error,\s*/, "");
    }
    return new ApiError(Object.values(fieldErrors)[0] ?? "Please check your input", status, fieldErrors);
  }
  return new ApiError(`Request failed with status ${status}`, status);
}

async function refreshSession(): Promise<boolean> {
  refreshInFlight ??= (async () => {
    try {
      if (!csrfToken) {
        const { csrf_token } = await rawRequest<{ csrf_token: string }>("/auth/csrf", { skipRefresh: true });
        setCsrfToken(csrf_token);
      }
      if (!csrfToken) return false; // no session cookies at all
      const session = await rawRequest<{ csrf_token: string }>("/auth/refresh", { method: "POST", skipRefresh: true });
      setCsrfToken(session.csrf_token);
      return true;
    } catch {
      return false;
    } finally {
      refreshInFlight = null;
    }
  })();
  return refreshInFlight;
}

async function rawRequest<T>(path: string, { body, query, timeoutMs = body instanceof FormData ? 60000 : 10000, headers, signal, skipRefresh: _skip, ...init }: RequestOptions = {}): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  signal?.addEventListener("abort", () => controller.abort());

  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(query ?? {})) if (v !== undefined && v !== null && v !== "") params.set(k, String(v));
  const qs = params.size ? `?${params}` : "";
  const method = (init.method ?? "GET").toUpperCase();

  try {
    const res = await fetch(`${env.apiBaseUrl}${API_V1_PREFIX}${path}${qs}`, {
      ...init,
      credentials: "include",
      headers: {
        Accept: "application/json",
        ...(body !== undefined && !(body instanceof FormData) ? { "Content-Type": "application/json" } : {}),
        ...(method !== "GET" && csrfToken ? { "X-CSRF-Token": csrfToken } : {}),
        ...headers,
      },
      body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body),
      signal: controller.signal,
    });
    if (res.status === 204) return undefined as T;
    const payload: unknown = await res.json().catch(() => null);
    if (!res.ok) throw parseError(res.status, payload);
    return payload as T;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new ApiError(signal?.aborted ? "Request cancelled" : "The server took too long to respond", undefined, {}, err);
    }
    throw new ApiError("Unable to reach the ARTELUNE API", undefined, {}, err);
  } finally {
    clearTimeout(timer);
  }
}

/** Typed JSON client. On a 401 it silently refreshes the session once and retries. */
async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  try {
    return await rawRequest<T>(path, options);
  } catch (err) {
    const canRetry = err instanceof ApiError && err.status === 401 && !options.skipRefresh && !AUTH_PATHS.includes(path);
    if (!canRetry) throw err;
    if (await refreshSession()) return rawRequest<T>(path, { ...options, skipRefresh: true });
    onSessionLost?.();
    throw err;
  }
}

export const apiClient = {
  get: <T>(path: string, options?: RequestOptions) => request<T>(path, { ...options, method: "GET" }),
  post: <T>(path: string, body?: unknown, options?: RequestOptions) => request<T>(path, { ...options, method: "POST", body }),
  put: <T>(path: string, body?: unknown, options?: RequestOptions) => request<T>(path, { ...options, method: "PUT", body }),
  patch: <T>(path: string, body?: unknown, options?: RequestOptions) => request<T>(path, { ...options, method: "PATCH", body }),
  delete: <T = void>(path: string, options?: RequestOptions) => request<T>(path, { ...options, method: "DELETE" }),
  /** Used on app boot: tries /auth/me, falling back to a silent refresh. */
  refreshSession,
};