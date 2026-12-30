export const getApiUrl = () => {
  if (process.env.NEXT_PUBLIC_API_URL) {
    const url = process.env.NEXT_PUBLIC_API_URL.trim().replace(/\/+$/, '');
    return url.endsWith('/api/v1') ? url : `${url}/api/v1`;
  }
  if (typeof window !== 'undefined') {
    const host = window.location.hostname;
    if (host === 'localhost' || host === '127.0.0.1' || host.startsWith('192.168.') || host.startsWith('10.') || host.endsWith('.local')) {
      return `${window.location.protocol}//${host}:3333/api/v1`;
    }
  }
  return 'https://api-fisio-production.up.railway.app/api/v1';
};

export async function fetchApi<T = any>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token =
    typeof window !== 'undefined'
      ? sessionStorage.getItem('auth_token') || localStorage.getItem('auth_token')
      : null;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const baseUrl = getApiUrl();
  const response = await fetch(`${baseUrl}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`, {
    ...options,
    headers,
  });

  if (response.status === 401 && typeof window !== 'undefined') {
    // Session expired or unauthenticated
    if (!window.location.pathname.startsWith('/login') && !window.location.pathname.startsWith('/register')) {
      sessionStorage.removeItem('auth_token');
      sessionStorage.removeItem('auth_user');
      localStorage.removeItem('auth_token');
      localStorage.removeItem('auth_user');
      window.location.href = '/login?expired=1';
    }
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    let errMsg = data.message || data.error;
    if (!errMsg && data.errors) {
      if (Array.isArray(data.errors)) {
        errMsg = data.errors.map((e: any) => e.message || e).join('; ');
      } else if (typeof data.errors === 'object') {
        errMsg = Object.values(data.errors).join('; ');
      }
    }
    const err: any = new Error(errMsg || `Erro ${response.status}: Falha na requisição`);
    err.response = { data, status: response.status };
    throw err;
  }

  return data as T;
}

export const api = {
  get: <T = any>(endpoint: string, options?: RequestInit) =>
    fetchApi<T>(endpoint, { ...options, method: 'GET' }),

  post: <T = any>(endpoint: string, body?: any, options?: RequestInit) =>
    fetchApi<T>(endpoint, {
      ...options,
      method: 'POST',
      body: JSON.stringify(body),
    }),

  put: <T = any>(endpoint: string, body?: any, options?: RequestInit) =>
    fetchApi<T>(endpoint, {
      ...options,
      method: 'PUT',
      body: JSON.stringify(body),
    }),

  patch: <T = any>(endpoint: string, body?: any, options?: RequestInit) =>
    fetchApi<T>(endpoint, {
      ...options,
      method: 'PATCH',
      body: body !== undefined ? JSON.stringify(body) : undefined,
    }),

  delete: <T = any>(endpoint: string, options?: RequestInit) =>
    fetchApi<T>(endpoint, { ...options, method: 'DELETE' }),
};
