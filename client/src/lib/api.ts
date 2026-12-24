import type {
  AuthResponse,
  ListReadingsParams,
  Pagination,
  Reading,
  ReadingInput,
  Report,
  ReportType,
  User,
} from "./types";

const API_BASE = (import.meta.env.VITE_API_URL || "/api").replace(/\/+$/, "");
export const TOKEN_STORAGE_KEY = "sweety_token";

interface ApiErrorBody {
  error?: {
    code?: string;
    message?: string;
    details?: {
      fieldErrors?: Record<string, string[] | undefined>;
      formErrors?: string[];
    };
  };
}

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly fieldErrors: Record<string, string[]> = {},
    public readonly formErrors: string[] = [],
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

function notifyUnauthorized() {
  window.dispatchEvent(new Event("sweety:unauthorized"));
}

async function request<T>(
  path: string,
  options: { method?: string; body?: unknown; signal?: AbortSignal } = {},
): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = { Accept: "application/json" };
  if (options.body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method: options.method ?? "GET",
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: options.signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new ApiError(0, "NETWORK_ERROR", "Could not reach the server. Check your connection and try again.");
  }

  if (response.status === 204) return undefined as T;

  let body: unknown = null;
  try {
    body = await response.json();
  } catch {
    body = null;
  }

  if (!response.ok) {
    const payload = (body ?? {}) as ApiErrorBody;
    const rawFieldErrors = payload.error?.details?.fieldErrors ?? {};
    const fieldErrors: Record<string, string[]> = {};
    for (const [field, messages] of Object.entries(rawFieldErrors)) {
      if (Array.isArray(messages) && messages.length > 0) fieldErrors[field] = messages;
    }

    const error = new ApiError(
      response.status,
      payload.error?.code ?? "REQUEST_FAILED",
      payload.error?.message ?? "Something went wrong. Please try again.",
      fieldErrors,
      payload.error?.details?.formErrors ?? [],
    );

    // An authenticated request was rejected. Clear the stale session. Login
    // failures are excluded because there is no active session to expire.
    if (
      response.status === 401 &&
      token &&
      !path.startsWith("/auth/login") &&
      !path.startsWith("/auth/register")
    ) {
      notifyUnauthorized();
    }

    throw error;
  }

  return body as T;
}

function toQueryString(params: Record<string, string | number | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") search.set(key, String(value));
  }
  const query = search.toString();
  return query ? `?${query}` : "";
}

export const api = {
  auth: {
    register(input: { name: string; email: string; password: string }) {
      return request<AuthResponse>("/auth/register", { method: "POST", body: input });
    },
    login(input: { email: string; password: string }) {
      return request<AuthResponse>("/auth/login", { method: "POST", body: input });
    },
    me() {
      return request<{ user: User }>("/auth/me");
    },
  },
  readings: {
    list(params: ListReadingsParams = {}) {
      const query = toQueryString({
        from: params.from,
        to: params.to,
        limit: params.limit,
        page: params.page,
        order: params.order,
      });
      return request<{ readings: Reading[]; pagination: Pagination }>(`/readings${query}`);
    },
    get(id: number) {
      return request<{ reading: Reading }>(`/readings/${id}`);
    },
    create(input: ReadingInput) {
      return request<{ reading: Reading }>("/readings", { method: "POST", body: input });
    },
    update(id: number, input: ReadingInput) {
      return request<{ reading: Reading }>(`/readings/${id}`, { method: "PUT", body: input });
    },
    remove(id: number) {
      return request<void>(`/readings/${id}`, { method: "DELETE" });
    },
  },
  reports: {
    get(type: ReportType, date: string) {
      return request<{ report: Report }>(`/reports/${type}${toQueryString({ date })}`);
    },
  },
};

export const queryKeys = {
  todayReadings: (date: string) => ["readings", "list", { from: date, to: date, limit: 4 }] as const,
  readingList: (params: ListReadingsParams) => ["readings", "list", params] as const,
  allReadings: ["readings"] as const,
  report: (type: ReportType, date: string) => ["reports", type, date] as const,
  allReports: ["reports"] as const,
};
