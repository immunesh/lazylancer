const { randomBytes, timingSafeEqual } = require("crypto");
const env = require("../config/env");

const COOKIE = "oauth_state";
const COOKIE_MAX_AGE_MS = 10 * 60 * 1000;
const CODE_TTL_MS = 60 * 1000;
const NONCE = /^[\w-]{32,128}$/;

const safeEqual = (a, b) => {
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  return left.length === right.length && timingSafeEqual(left, right);
};

const isValidNonce = (nonce) => typeof nonce === "string" && NONCE.test(nonce);

const cookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: env.isProduction,
  path: "/api/auth/google",
};

const readCookie = (req) => {
  const entry = (req.headers.cookie || "")
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${COOKIE}=`));
  return entry ? entry.slice(COOKIE.length + 1) : "";
};

// State store for passport-oauth2. A random value goes both to Google and into a
// cookie, so a callback only counts in the browser that started the login. It
// also carries the frontend's nonce through to the callback.
// passport-oauth2 picks the call signature by argument count: keep it at four.
const stateStore = {
  store(req, { nonce }, meta, callback) {
    const handle = randomBytes(24).toString("base64url");
    req.res.cookie(COOKIE, `${handle}.${nonce}`, {
      ...cookieOptions,
      maxAge: COOKIE_MAX_AGE_MS,
    });
    callback(null, handle);
  },

  verify(req, providedState, meta, callback) {
    const [handle, nonce] = readCookie(req).split(".");
    req.res.clearCookie(COOKIE, cookieOptions);
    if (!handle || !isValidNonce(nonce) || !safeEqual(handle, providedState)) {
      return callback(null, false, { message: "Invalid login state" });
    }
    callback(null, true, nonce);
  },
};

// The browser is redirected with a short-lived, single-use code instead of the
// token itself. Only the tab that knows the nonce can redeem it.
// Codes live in memory: running several API processes needs a shared store.
const pending = new Map();

const createCode = (userId, nonce) => {
  const now = Date.now();
  pending.forEach((entry, code) => {
    if (entry.expiresAt <= now) pending.delete(code);
  });
  const code = randomBytes(32).toString("base64url");
  pending.set(code, { userId: String(userId), nonce, expiresAt: now + CODE_TTL_MS });
  return code;
};

const redeemCode = (code, nonce) => {
  const entry = pending.get(code);
  pending.delete(code);
  if (!entry || entry.expiresAt <= Date.now() || !safeEqual(entry.nonce, nonce)) return null;
  return entry.userId;
};

module.exports = { stateStore, createCode, redeemCode, isValidNonce };
