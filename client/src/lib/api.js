// Tiny fetch-based client (replaces axios, ~14 KB gz saved). Same surface the app uses:
// api.get(url, { params }) / post / patch / delete → Promise<{ data }>, errors carry `.response`.
const BASE = import.meta.env.VITE_API_URL || '/api';
const TIMEOUT = 90_000;

class ApiError extends Error {
  constructor(message, response, code) {
    super(message);
    this.response = response;
    this.code = code;
  }
}

async function request(method, url, body, { params } = {}) {
  const qs = params ? `?${new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== ''))}` : '';
  const headers = {};
  const token = localStorage.getItem('lakshya_token');
  if (token) headers.Authorization = `Bearer ${token}`;
  const isForm = body instanceof FormData;
  if (body !== undefined && !isForm) headers['Content-Type'] = 'application/json';

  let res;
  try {
    res = await fetch(BASE + url + qs, {
      method,
      headers,
      body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT),
    });
  } catch (err) {
    throw new ApiError(err.name === 'TimeoutError' ? 'Request timed out' : 'Network error — is the server running?', undefined, err.name === 'TimeoutError' ? 'ECONNABORTED' : 'ERR_NETWORK');
  }

  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) {
    if (res.status === 401 && !url.startsWith('/auth/')) {
      localStorage.removeItem('lakshya_token');
      if (!location.pathname.startsWith('/login')) location.assign('/login');
    }
    throw new ApiError(data?.message || `Request failed (${res.status})`, { status: res.status, data });
  }
  if (method !== 'GET') onMutate?.(url);
  return { data };
}

let onMutate;
/** Lets the query cache invalidate after writes without a circular import. */
export const setMutationListener = (fn) => {
  onMutate = fn;
};

export const api = {
  get: (url, opts) => request('GET', url, undefined, opts),
  post: (url, body, opts) => request('POST', url, body ?? {}, opts),
  patch: (url, body, opts) => request('PATCH', url, body ?? {}, opts),
  delete: (url, opts) => request('DELETE', url, undefined, opts),
};

export const errMsg = (err, fallback = 'Something went wrong') => err?.response?.data?.message || err?.message || fallback;
