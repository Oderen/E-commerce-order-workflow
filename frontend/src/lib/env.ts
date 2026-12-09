const rawApiBaseUrl = import.meta.env.VITE_API_BASE_URL;

if (!rawApiBaseUrl) {
  if (import.meta.env.PROD) {
    throw new Error("VITE_API_BASE_URL is required in production builds");
  }
  console.warn("VITE_API_BASE_URL is not set; falling back to http://localhost:3000");
}

export const API_BASE_URL = (rawApiBaseUrl ?? "http://localhost:3000").replace(/\/+$/, "");
