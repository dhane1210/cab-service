import axios from "axios";

// Dynamically set the base URL based on environment variables
const baseURL =
  import.meta.env.VITE_API_BASE_URL || "/api";

const api = axios.create({
  baseURL,
  timeout: 10000,
  headers: { "Content-Type": "application/json" },
});

// Add a request interceptor to include the JWT token in headers
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token && !config.headers.Authorization && !["/user/login", "/user/add-user"].includes(config.url ?? "")) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(response => response, error => {
  if (error.response?.status === 401 && error.config?.headers?.Authorization === `Bearer ${localStorage.getItem("token")}`) {
    window.dispatchEvent(new Event("cab-session-expired"));
  }
  return Promise.reject(error);
});
export function apiMessage(error: unknown, fallback: string) {
  if (!axios.isAxiosError(error)) return fallback;
  const status = error.response?.status;
  const body = error.response?.data;
  if (!status || status >= 500) return fallback;
  if (typeof body === "string" && body.trim() && !body.trimStart().startsWith("<")) return body;
  return body?.detail || body?.message || body?.error || fallback;
}

export default api;
