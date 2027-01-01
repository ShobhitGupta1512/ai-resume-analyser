import axios from "axios";
import { getToken, removeToken, saveToken } from "../store/auth/authHelpers";

// ══════════════════════════════════════════════════════════════
// 🌐 Base Axios Client
// baseURL uses "/api" so Vite proxy forwards to localhost:5000.
// This avoids CORS preflight issues with withCredentials: true.
// ══════════════════════════════════════════════════════════════
const api = axios.create({
  baseURL:         "/api",   // ← Vite proxy → http://localhost:5000/api
  timeout:         60000,    // 60s for AI processing
  withCredentials: true,     // send httpOnly refresh-token cookie
});

// ══════════════════════════════════════════════════════════════
// 🔒 Request Interceptor — Attach JWT Access Token
// ══════════════════════════════════════════════════════════════
api.interceptors.request.use(
  (config) => {
    const token = getToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// ══════════════════════════════════════════════════════════════
// ⚠️ Response Interceptor
// Unwraps response.data on success.
// On 401, attempts silent token refresh once, then redirects.
// ══════════════════════════════════════════════════════════════
let isRefreshing = false;
let refreshQueue = [];  // requests waiting for the new token

const processQueue = (error, token = null) => {
  refreshQueue.forEach((p) => (error ? p.reject(error) : p.resolve(token)));
  refreshQueue = [];
};

api.interceptors.response.use(
  (response) => response.data,  // unwrap on every success

  async (error) => {
    // Server completely unreachable
    if (!error.response) {
      return Promise.reject({
        message: "Server unreachable. Make sure the backend is running.",
        status:  0,
      });
    }

    const originalRequest = error.config;
    const isAuthRequest = /\/auth\/(register|verify-email|resend-otp|login|verify-login|forgot-password|resend-password-reset|verify-password-reset|reset-password|refresh|logout)(?:[/?]|$)/.test(
      originalRequest?.url || ""
    );

    // ── Silent token refresh on 401 ──────────────────────────
    if (
      error.response.status === 401 &&
      originalRequest &&
      !isAuthRequest &&
      !originalRequest._retry
    ) {
      originalRequest._retry = true;

      // If a refresh is already in flight, queue this request
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          refreshQueue.push({ resolve, reject });
        })
          .then((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            return api(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      isRefreshing = true;

      try {
        // Use plain axios to avoid interceptor loop
        const res = await axios.post(
          "/api/auth/refresh",
          {},
          { withCredentials: true }
        );
        const { accessToken } = res.data;

        saveToken(accessToken);
        api.defaults.headers.common.Authorization = `Bearer ${accessToken}`;
        processQueue(null, accessToken);

        originalRequest.headers.Authorization = `Bearer ${accessToken}`;
        return api(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError, null);
        removeToken();
        window.location.href = "/";  // back to landing — re-auth via modal
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    // ── Normalise error shape ─────────────────────────────────
    const data = error.response?.data;
    const proxyErrorText = typeof data === "string" ? data : "";
    const isBackendProxyFailure =
      error.response?.status === 500 &&
      /http proxy error|econnrefused/i.test(proxyErrorText);
    const message = isBackendProxyFailure
      ? "The backend API is unreachable. Start the backend server and check that VITE_API_BASE_URL points to it."
      : [data?.message, data?.error?.message, data?.error, error.message]
          .find((m) => typeof m === "string" && m) ||
        "An unexpected error occurred.";

    return Promise.reject({
      message,
      status: error.response?.status,
      data,
    });
  }
);


// ══════════════════════════════════════════════════════════════
// 🔐 AUTH ROUTES
// ══════════════════════════════════════════════════════════════
export const register     = (data) => api.post("/auth/register",     data);
export const verifyEmail  = (data) => api.post("/auth/verify-email", data);
export const resendOtp    = (data) => api.post("/auth/resend-otp",   data);
export const login        = (data) => api.post("/auth/login",        data);
export const verifyLogin  = (data) => api.post("/auth/verify-login", data);
export const requestPasswordReset = (data) => api.post("/auth/forgot-password", data);
export const resendPasswordResetOtp = (data) => api.post("/auth/resend-password-reset", data);
export const verifyPasswordResetOtp = (data) => api.post("/auth/verify-password-reset", data);
export const resetPassword = (data) => api.post("/auth/reset-password", data);
export const refreshToken = ()     => api.post("/auth/refresh");
export const logout       = ()     => api.post("/auth/logout");
export const getMe        = ()     => api.get("/auth/me");

// ══════════════════════════════════════════════════════════════
// 📄 RESUME ROUTES
// ══════════════════════════════════════════════════════════════
export const uploadResume = (file, jobDescription = "") => {
  const form = new FormData();
  form.append("resumeFile", file);

  if (jobDescription.trim()) {
    form.append("jobDescription", jobDescription.trim());
  }

  return api.post("/upload", form);
};

export const matchJob      = (data) => api.post("/match",       data);
export const getFeedback   = (data) => api.post("/feedback",    data);
export const getHistory    = ()     => api.get("/history");
export const getHistoryEntry = (id) => api.get(`/history/${id}`);
export const deleteHistory = (id)   => api.delete(`/history/${id}`);

// ══════════════════════════════════════════════════════════════
// 🛠️ UTILITY
// ══════════════════════════════════════════════════════════════
export const healthCheck = () => api.get("/health");

export default api;