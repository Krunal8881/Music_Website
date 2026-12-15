import api from "../services/api.js";

export default function getMediaUrl(mediaUrl) {
  if (!mediaUrl) return "";
  const fallbackOrigin =
    typeof window === "undefined" ? "http://localhost:5173" : window.location.origin;
  const apiBaseUrl = api.defaults.baseURL || "http://localhost:5000/api";
  const serverOrigin = new URL(apiBaseUrl, fallbackOrigin).origin;
  return new URL(mediaUrl, `${serverOrigin}/`).href;
}
