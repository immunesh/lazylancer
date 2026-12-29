import { SERVER_URL } from "../config";

const NONCE_KEY = "google-login-nonce";

export const LOGIN_ERRORS = {
  google_failed: "Google login did not complete. Please try again.",
  google_unavailable: "Google login is not set up on this server.",
};

// The nonce stays in this tab and proves, when we come back, that the login was
// started here.
export const startGoogleLogin = () => {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  const nonce = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  sessionStorage.setItem(NONCE_KEY, nonce);
  window.location.href = `${SERVER_URL}/api/auth/google?nonce=${nonce}`;
};

export const takeGoogleNonce = () => {
  const nonce = sessionStorage.getItem(NONCE_KEY);
  sessionStorage.removeItem(NONCE_KEY);
  return nonce;
};
