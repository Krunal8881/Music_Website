import axios from "axios";

const configuredApiUrl =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";
const apiBaseUrl = new URL(
  configuredApiUrl,
  typeof window === "undefined" ? "http://localhost:5173" : window.location.origin,
);
const loopbackHosts = ["localhost", "127.0.0.1", "[::1]"];

if (
  typeof window !== "undefined" &&
  loopbackHosts.includes(apiBaseUrl.hostname) &&
  !loopbackHosts.includes(window.location.hostname)
) {
  apiBaseUrl.hostname = window.location.hostname;
}

const api = axios.create({
  baseURL: apiBaseUrl.href.replace(/\/$/, ""),
  withCredentials: true,
});

export default api;
