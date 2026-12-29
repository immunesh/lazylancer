import axios from "axios";
import { SERVER_URL } from "../config";

export const SESSION_EXPIRED = "session-expired";

const API = axios.create({ baseURL: `${SERVER_URL}/api` });

API.interceptors.request.use((req) => {
  const token = localStorage.getItem("token");
  if (token) req.headers.Authorization = `Bearer ${token}`;
  return req;
});

// The token has expired or was revoked. App listens and signs the user out.
API.interceptors.response.use(undefined, (error) => {
  if (error.response?.status === 401) window.dispatchEvent(new Event(SESSION_EXPIRED));
  return Promise.reject(error);
});

// There is no response at all when the server cannot be reached.
export const getErrorMessage = (error) =>
  error.response?.data?.message || "Could not reach the server. Please try again.";

export default API;
