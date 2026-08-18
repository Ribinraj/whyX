import type {
  ListResult,
  PaginationMeta,
  ResourceRow,
  TableQuery,
} from "@/lib/types";
import { isRecord } from "@/lib/utils";

export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1"
).replace(/\/$/, "");

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code = "API_ERROR",
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

interface RequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  token?: string;
}

interface ApiSuccessEnvelope<T> {
  success: true;
  data: T;
  meta: unknown;
}

interface ApiAuthLifecycle {
  refreshAccessToken: (expiredAccessToken: string) => Promise<string | null>;
  onAuthenticationFailure: () => void;
}

let authLifecycle: ApiAuthLifecycle | null = null;
let refreshInFlight: Promise<string | null> | null = null;

export function configureApiAuthLifecycle(lifecycle: ApiAuthLifecycle): () => void {
  authLifecycle = lifecycle;
  return () => {
    if (authLifecycle === lifecycle) authLifecycle = null;
  };
}

async function replacementAccessToken(expiredAccessToken: string): Promise<string | null> {
  if (!authLifecycle) return null;
  if (!refreshInFlight) {
    const lifecycle = authLifecycle;
    refreshInFlight = lifecycle.refreshAccessToken(expiredAccessToken).finally(() => {
      refreshInFlight = null;
    });
  }
  return refreshInFlight;
}

function errorFromPayload(payload: unknown, status: number): ApiError {
  if (isRecord(payload) && isRecord(payload.error)) {
    return new ApiError(
      String(payload.error.message ?? "The request could not be completed."),
      status,
      String(payload.error.code ?? "API_ERROR"),
      payload.error.details,
    );
  }
  return new ApiError("The request could not be completed.", status);
}

function unwrapEnvelope<T>(payload: unknown): ApiSuccessEnvelope<T> {
  if (!isRecord(payload) || payload.success !== true || !("data" in payload)) {
    if (isRecord(payload) && payload.success === false) throw errorFromPayload(payload, 502);
    throw new ApiError("The API returned an unsupported response envelope.", 502, "INVALID_RESPONSE");
  }
  return {
    success: true,
    data: payload.data as T,
    meta: payload.meta,
  };
}

async function requestEnvelope<T>(
  path: string,
  options: RequestOptions = {},
  allowAuthRetry = true,
): Promise<ApiSuccessEnvelope<T>> {
  const headers = new Headers(options.headers);
  if (options.body !== undefined) headers.set("Content-Type", "application/json");
  if (options.token) headers.set("Authorization", `Bearer ${options.token}`);

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`, {
      ...options,
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
  } catch (error) {
    throw new ApiError(
      error instanceof Error ? error.message : "The API is unreachable.",
      0,
      "NETWORK_ERROR",
    );
  }

  const text = await response.text();
  let payload: unknown = null;
  if (text) {
    try {
      payload = JSON.parse(text) as unknown;
    } catch {
      payload = { error: { message: text } };
    }
  }
  if (response.status === 401 && options.token && allowAuthRetry && authLifecycle) {
    let replacement: string | null = null;
    try {
      replacement = await replacementAccessToken(options.token);
    } catch {
      replacement = null;
    }
    if (replacement) {
      const retryOptions = { ...options, token: replacement };
      try {
        return await requestEnvelope<T>(path, retryOptions, false);
      } catch (retryError) {
        if (retryError instanceof ApiError && retryError.status === 401) authLifecycle?.onAuthenticationFailure();
        throw retryError;
      }
    }
    authLifecycle.onAuthenticationFailure();
  }
  if (!response.ok) throw errorFromPayload(payload, response.status);
  return unwrapEnvelope<T>(payload);
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  return (await requestEnvelope<T>(path, options)).data;
}

function queryString(query: TableQuery): string {
  const params = new URLSearchParams({
    page: String(query.page),
    pageSize: String(query.pageSize),
    sortDirection: query.sortDirection,
  });
  if (query.search) params.set("search", query.search);
  if (query.sortBy) params.set("sortBy", query.sortBy);
  Object.entries(query.filters).forEach(([key, value]) => {
    if (value) params.set(key, value);
  });
  return params.toString();
}

function normalizeMeta(
  meta: unknown,
  query: TableQuery,
  rowCount: number,
): PaginationMeta {
  const value = isRecord(meta) ? meta : {};
  const total = Number(value.total ?? value.totalCount ?? rowCount);
  const pageSize = Number(value.pageSize ?? value.limit ?? query.pageSize);
  const page = Number(value.page ?? query.page);
  return {
    page,
    pageSize,
    total,
    totalPages: Number(value.totalPages ?? value.pageCount ?? Math.max(1, Math.ceil(total / pageSize))),
  };
}

export const api = {
  request,
  async getList<T extends ResourceRow>(
    path: string,
    query: TableQuery,
    token: string,
    signal?: AbortSignal,
  ): Promise<ListResult<T>> {
    const envelope = await requestEnvelope<unknown>(`${path}?${queryString(query)}`, {
      token,
      signal,
    });
    const payload = envelope.data;
    const wrapper = isRecord(payload) ? payload : {};
    const candidates = [
      payload,
      wrapper.items,
      wrapper.rows,
      wrapper.results,
      wrapper.data,
    ];
    const rows = candidates.find(Array.isArray);
    if (!Array.isArray(rows)) {
      throw new ApiError("The API returned an unsupported list response.", 502, "INVALID_RESPONSE");
    }
    return {
      rows: rows as T[],
      meta: normalizeMeta(envelope.meta ?? wrapper.meta ?? wrapper.pagination, query, rows.length),
    };
  },
  post<T>(path: string, body: unknown, token?: string): Promise<T> {
    return request<T>(path, { method: "POST", body, token });
  },
  patch<T>(path: string, body: unknown, token?: string): Promise<T> {
    return request<T>(path, { method: "PATCH", body, token });
  },
  put<T>(path: string, body: unknown, token?: string): Promise<T> {
    return request<T>(path, { method: "PUT", body, token });
  },
  delete<T>(path: string, token?: string): Promise<T> {
    return request<T>(path, { method: "DELETE", token });
  },
};
