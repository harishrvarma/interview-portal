import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:3000/api";

let isRefreshing = false;
let failedQueue = [];

function processQueue(error, token = null) {
  failedQueue.forEach((p) => (error ? p.reject(error) : p.resolve(token)));
  failedQueue = [];
}

axios.interceptors.response.use(
  (res) => res,
  async (err) => {
    const original = err.config;
    if (err.response?.status === 401 && original && !original._retry && original.url && !original.url.includes("/auth/refresh") && !original.url.includes("/auth/login") && !original.url.includes("/frontend/registration/login")) {
      original._retry = true;
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        }).then((token) => {
          original.headers.Authorization = `Bearer ${token}`;
          return axios(original);
        });
      }
      isRefreshing = true;
      try {
        const storedRefreshToken = localStorage.getItem("refreshToken");
        if (!storedRefreshToken) throw new Error("No refresh token.");
        const res = await axios.post(`${API_BASE_URL}/auth/refresh`, { token: storedRefreshToken });
        const { accessToken, refreshToken } = res.data.data;
        localStorage.setItem("accessToken", accessToken);
        localStorage.setItem("refreshToken", refreshToken);
        processQueue(null, accessToken);
        original.headers.Authorization = `Bearer ${accessToken}`;
        return axios(original);
      } catch (refreshErr) {
        processQueue(refreshErr, null);
        localStorage.removeItem("accessToken");
        localStorage.removeItem("refreshToken");
        if (window.location.pathname.startsWith('/admin') || (original.url && !original.url.includes('/frontend/'))) {
          window.location.href = "/admin/login";
        } else {
          window.location.href = "/login";
        }
        return Promise.reject(refreshErr);
      } finally {
        isRefreshing = false;
      }
    }
    return Promise.reject(err);
  }
);

export async function callApi(path, {
  method = "GET",
  body = null,
  headers = {},
  params = {},
  responseType = "json",
} = {}) {
  const token = localStorage.getItem("accessToken");

  if (!token) {
    throw new Error("No access token available. User may be unauthenticated.");
  }

  const isFormData = body instanceof FormData;

  const requestHeaders = {
    Accept: responseType === "blob" ? "*/*" : "application/json",
    Authorization: `Bearer ${token}`,
    ...headers,
  };

  if (!isFormData && body !== null && responseType !== "blob") {
    requestHeaders["Content-Type"] = "application/json";
  }

  const config = {
    url: `${API_BASE_URL}${path}`,
    method,
    headers: requestHeaders,
    ...(body !== null && { data: body }),
    params,
    responseType,
  };

  try {
    const response = await axios(config);
    if (responseType === "blob") return response.data;
    if (response.data?.success === false) throw new Error(response.data.error?.message || response.data.message);
    return response.data;
  } catch (err) {
    if (err.response) {
      const resData = err.response.data;
      console.error("[API Error]", err.response.status, JSON.stringify(resData));
      const message = resData?.error?.message || resData?.message || "Something went wrong.";
      const errors  = resData?.error?.details || resData?.errors;
      if (errors) throw new ApiError(message, errors, err.response.status);
      throw new Error(message);
    }
    throw new Error(err.message);
  }
}

export class ApiError extends Error {
  constructor(message, errors, status) {
    super(message);
    this.name = "ApiError";
    this.status = status;

    if (errors) {
      const result = {};
      if (Array.isArray(errors)) {
        errors.forEach((err) => {
          if (err && typeof err === "object") {
            const field = err.field || err.path;
            if (field) {
              result[field] = err.message;
            }
          }
        });
      } else {
        Object.entries(errors).forEach(([key, messages]) => {
          const path = key.split(".");
          let current = result;
          path.forEach((segment, index) => {
            if (index === path.length - 1) {
              current[segment] = Array.isArray(messages) ? messages[0] : messages;
            } else {
              current[segment] = current[segment] || {};
              current = current[segment];
            }
          });
        });
      }
      this.errors = result;
    }
  }
}
