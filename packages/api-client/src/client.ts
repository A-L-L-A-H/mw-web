export interface RequestConfig {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  headers?: Record<string, string>;
  credentials?: RequestCredentials;
  signal?: AbortSignal;
}

export interface ApiClientConfig {
  baseUrl: string;
  getSessionToken?: () => string | null | undefined;
  setSessionToken?: (token: string | null) => void;
  onUnauthorized?: () => void;
  onError?: (error: ApiError) => void;
}

export interface ApiError extends Error {
  status: number;
  code?: string;
  details?: Record<string, unknown>;
}

export interface RequestOptions extends RequestConfig {
  body?: unknown;
  params?: Record<string, string | number | boolean | undefined>;
}

function isApiError(error: unknown): error is ApiError {
  return error instanceof Error && 'status' in error;
}

function buildUrl(baseUrl: string, path: string, params?: Record<string, string | number | boolean | undefined>): string {
  const url = new URL(path, baseUrl);
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        url.searchParams.append(key, String(value));
      }
    });
  }
  return url.toString();
}

function parseError(error: unknown, status: number): ApiError {
  if (isApiError(error)) return error;
  const message = error instanceof Error ? error.message : String(error);
  const apiError = new Error(message) as ApiError;
  apiError.status = status;
  return apiError;
}

export function createApiClient(config: ApiClientConfig) {
  const { baseUrl, getSessionToken, setSessionToken, onUnauthorized, onError } = config;

  const refreshToken = async (): Promise<boolean> => {
    try {
      const response = await fetch(`${baseUrl}/v1/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
      });
      if (response.ok) {
        const data = await response.json();
        if (data.userId && setSessionToken) {
          // Session refreshed successfully
          return true;
        }
      }
      return false;
    } catch {
      return false;
    }
  };

  const request = async <T>(path: string, options: RequestOptions = {}): Promise<T> => {
    const { method = 'GET', body, params, headers = {}, ...fetchOptions } = options;

    const token = getSessionToken?.();
    const requestHeaders: Record<string, string> = {
      'Content-Type': 'application/json',
      ...headers,
    };

    if (token) {
      requestHeaders['Authorization'] = `Bearer ${token}`;
    }

    const url = buildUrl(baseUrl, path, params);

    let response: Response;
    try {
      response = await fetch(url, {
        method,
        headers: requestHeaders,
        body: body !== undefined ? JSON.stringify(body) : null,
        credentials: 'include',
        ...fetchOptions,
      });
    } catch (error) {
      const apiError = parseError(error, 0);
      onError?.(apiError);
      throw apiError;
    }

    // Handle 401 - try token refresh once
    if (response.status === 401) {
      const refreshed = await refreshToken();
      if (refreshed) {
        // Retry with new token
        const newToken = getSessionToken?.();
        if (newToken) {
          requestHeaders['Authorization'] = `Bearer ${newToken}`;
          response = await fetch(url, {
            method,
            headers: requestHeaders,
            body: body !== undefined ? JSON.stringify(body) : null,
            credentials: 'include',
            ...fetchOptions,
          });
        }
      } else {
        // Refresh failed - clear token and notify
        setSessionToken?.(null);
        onUnauthorized?.();
      }
    }

    const contentType = response.headers.get('content-type');
    const isJson = contentType?.includes('application/json');

    let data: unknown;
    try {
      data = isJson ? await response.json() : await response.text();
    } catch {
      data = null;
    }

    if (!response.ok) {
      const error = parseError(
        isJson && data && typeof data === 'object' && 'error' in data
          ? data
          : `HTTP ${response.status}: ${response.statusText}`,
        response.status,
      );
      if (isJson && data && typeof data === 'object' && 'code' in data) {
        error.code = String((data as Record<string, unknown>).code);
      }
      if (isJson && data && typeof data === 'object' && 'details' in data) {
        error.details = (data as Record<string, unknown>).details as Record<string, unknown>;
      }
      onError?.(error);
      throw error;
    }

    return data as T;
  };

  return {
    get: <T>(path: string, options?: Omit<RequestOptions, 'method' | 'body'>) => request<T>(path, { ...options, method: 'GET' }),
    post: <T>(path: string, body?: unknown, options?: Omit<RequestOptions, 'method'>) => request<T>(path, { ...options, method: 'POST', body }),
    put: <T>(path: string, body?: unknown, options?: Omit<RequestOptions, 'method'>) => request<T>(path, { ...options, method: 'PUT', body }),
    patch: <T>(path: string, body?: unknown, options?: Omit<RequestOptions, 'method'>) => request<T>(path, { ...options, method: 'PATCH', body }),
    delete: <T>(path: string, options?: Omit<RequestOptions, 'method' | 'body'>) => request<T>(path, { ...options, method: 'DELETE' }),
  };
}

// React Query keys factory
export const queryKeys = {
  concepts: {
    all: ['concepts'] as const,
    lists: () => [...queryKeys.concepts.all, 'list'] as const,
    list: (params: Record<string, unknown>) => [...queryKeys.concepts.lists(), params] as const,
    details: () => [...queryKeys.concepts.all, 'detail'] as const,
    detail: (publicId: string) => [...queryKeys.concepts.details(), publicId] as const,
  },
  ontologies: {
    all: ['ontologies'] as const,
    lists: () => [...queryKeys.ontologies.all, 'list'] as const,
    list: (params: Record<string, unknown>) => [...queryKeys.ontologies.lists(), params] as const,
    details: () => [...queryKeys.ontologies.all, 'detail'] as const,
    detail: (publicId: string) => [...queryKeys.ontologies.details(), publicId] as const,
    graph: (publicId: string, depth: number) => [...queryKeys.ontologies.all, 'graph', publicId, depth] as const,
  },
  research: {
    all: ['research'] as const,
    lists: () => [...queryKeys.research.all, 'list'] as const,
    list: (params: Record<string, unknown>) => [...queryKeys.research.lists(), params] as const,
    details: () => [...queryKeys.research.all, 'detail'] as const,
    detail: (publicId: string) => [...queryKeys.research.details(), publicId] as const,
  },
  documents: {
    all: ['documents'] as const,
    lists: () => [...queryKeys.documents.all, 'list'] as const,
    list: (params: Record<string, unknown>) => [...queryKeys.documents.lists(), params] as const,
    details: () => [...queryKeys.documents.all, 'detail'] as const,
    detail: (publicId: string) => [...queryKeys.documents.details(), publicId] as const,
    revisions: (publicId: string) => [...queryKeys.documents.all, 'revisions', publicId] as const,
    revision: (publicId: string, revisionId: string) => [...queryKeys.documents.all, 'revision', publicId, revisionId] as const,
    schedule: (publicId: string) => [...queryKeys.documents.all, 'schedule', publicId] as const,
    notifications: (publicId: string) => [...queryKeys.documents.all, 'notifications', publicId] as const,
  },
  auth: {
    me: ['auth', 'me'] as const,
  },
  health: ['health'] as const,
};