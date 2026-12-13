import axios, { type AxiosRequestConfig, type InternalAxiosRequestConfig } from 'axios';

interface RetriableConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

const baseURL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export const api = axios.create({
  baseURL,
  withCredentials: true,
  timeout: 20_000,
  headers: { 'Content-Type': 'application/json' },
});

let accessToken: string | null = null;
let isRefreshing = false;
let refreshQueue: Array<(data: { token: string | null; user: any | null }) => void> = [];

export const setAccessToken = (token: string | null) => {
  accessToken = token;
};

export const getAccessToken = () => accessToken;

export const refreshAccessToken = async (): Promise<{ token: string | null; user: any | null }> => {
  if (isRefreshing) {
    return new Promise((resolve) => refreshQueue.push(resolve));
  }

  isRefreshing = true;

  try {
    const res = await axios.post<{ data: { accessToken: string; user: any } }>(
      `${baseURL}/auth/refresh`,
      {},
      { withCredentials: true },
    );
    const token = res.data?.data?.accessToken || null;
    const user = res.data?.data?.user || null;

    setAccessToken(token);
    refreshQueue.forEach((resolve) => resolve({ token, user }));
    refreshQueue = [];
    return { token, user };
  } catch {
    setAccessToken(null);
    refreshQueue.forEach((resolve) => resolve({ token: null, user: null }));
    refreshQueue = [];
    return { token: null, user: null };
  } finally {
    isRefreshing = false;
  }
};

api.interceptors.request.use((config) => {
  if (accessToken) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config as RetriableConfig | undefined;

    if (
      error.response?.status === 401 &&
      original &&
      !original._retry &&
      !original.url?.endsWith('/auth/refresh') &&
      !original.url?.endsWith('/auth/login')
    ) {
      original._retry = true;
      const { token } = await refreshAccessToken();

      if (token) {
        original.headers = original.headers || {};
        original.headers.Authorization = `Bearer ${token}`;
        return api(original);
      }
    }

    return Promise.reject(error);
  },
);

export const request = async <T>(config: AxiosRequestConfig): Promise<T> => {
  const res = await api.request<T>(config);
  return res.data as T;
};

export default api;