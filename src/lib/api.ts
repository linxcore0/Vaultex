const API_BASE = '/api';

export function getToken() {
  return localStorage.getItem('vaultex_token');
}

export function setToken(token: string) {
  localStorage.setItem('vaultex_token', token);
}

export function removeToken() {
  localStorage.removeItem('vaultex_token');
}

export async function fetchApi(endpoint: string, options: RequestInit = {}) {
  const token = getToken();
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...options.headers,
  };
  
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => null);
    throw new Error(errorData?.error || `HTTP error ${res.status}`);
  }

  return res.json();
}
