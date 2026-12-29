const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { startApi } = require("./helpers");
const passport = require("../src/config/passport");
const User = require("../src/models/user.model");

let api;
before(async () => (api = await startApi()));
after(() => api.stop());

const NONCE = "n".repeat(43);

const useGoogleProfile = (profile) => {
  const strategy = passport._strategy("google");
  strategy._oauth2.getOAuthAccessToken = (code, params, cb) => cb(null, "access", "refresh", {});
  strategy.userProfile = (token, cb) => cb(null, profile);
};

const googleProfile = (id, email, verified = true) => ({
  id,
  displayName: "Google User",
  emails: [{ value: email, verified }],
  photos: [{ value: "https://lh3.example/photo" }],
});

const googleLogin = async (profile, { exchangeNonce = NONCE } = {}) => {
  useGoogleProfile(profile);
  const start = await api.request("GET", `/api/auth/google?nonce=${NONCE}`);
  const state = new URL(start.headers.get("location")).searchParams.get("state");
  const cookie = start.headers.get("set-cookie").split(";")[0];
  const callback = await api.request("GET", `/api/auth/google/callback?code=x&state=${state}`, {
    headers: { Cookie: cookie },
  });
  const location = new URL(callback.headers.get("location"));
  const code = location.searchParams.get("code");
  if (!code) return { location };
  const exchange = await api.request("POST", "/api/auth/google/exchange", {
    body: { code, nonce: exchangeNonce },
  });
  return { location, code, exchange };
};

test("signup and login never return the password hash", async () => {
  const body = { name: "Ann", email: "Ann@Example.com", password: "long-enough" };
  const signup = await api.request("POST", "/api/auth/signup", { body });
  assert.equal(signup.status, 201);
  assert.equal(signup.json.user.email, "ann@example.com");
  const login = await api.request("POST", "/api/auth/login", { body });
  assert.equal(login.status, 200);
  for (const text of [signup.text, login.text]) assert.doesNotMatch(text, /password"|\$2[aby]\$/);
});

test("signup validates its input", async () => {
  const valid = { name: "Bob", email: "bob@example.com", password: "long-enough" };
  for (const change of [{ password: "short" }, { email: "nope" }, { name: "" }, { email: { $ne: 1 } }]) {
    const res = await api.request("POST", "/api/auth/signup", { body: { ...valid, ...change } });
    assert.equal(res.status, 400, JSON.stringify(change));
  }
  assert.equal((await api.request("POST", "/api/auth/signup", { body: valid })).status, 201);
  assert.equal((await api.request("POST", "/api/auth/signup", { body: valid })).status, 409);
});

test("login refuses query operators and bad credentials", async () => {
  const user = await api.createUser();
  const attempts = [
    { email: { $gt: "" }, password: user.password },
    { email: user.email, password: "wrong-password" },
    { email: "nobody@example.com", password: user.password },
    {},
  ];
  for (const body of attempts) {
    const res = await api.request("POST", "/api/auth/login", { body });
    assert.equal(res.status, 400);
    assert.equal(res.json.token, undefined);
  }
});

test("accounts stored with a mixed-case email can still log in", async () => {
  const user = await api.createUser();
  await User.updateOne({ _id: user.id }, { email: "Legacy@Example.com" });
  const body = { email: "Legacy@Example.com", password: user.password };
  assert.equal((await api.request("POST", "/api/auth/login", { body })).status, 200);
});

test("malformed JSON and unknown routes give clean errors", async () => {
  const res = await fetch(`${api.url}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{",
  });
  assert.equal(res.status, 400);
  assert.deepEqual(await res.json(), { message: "Invalid request" });
  assert.equal((await api.request("GET", "/api/nope")).status, 404);
});

test("changing the password ends other sessions and keeps this one", async () => {
  const user = await api.createUser();
  const change = (body) =>
    api.request("PUT", "/api/profile/change-password", { token: user.token, body });
  const next = { newPassword: "another-password", confirmPassword: "another-password" };

  assert.equal((await change({ currentPassword: "wrong", ...next })).status, 400);
  const res = await change({ currentPassword: user.password, ...next });
  assert.equal(res.status, 200);

  const profile = (token) => api.request("GET", "/api/user/profile", { token });
  assert.equal((await profile(user.token)).status, 401);
  assert.equal((await profile(res.json.token)).status, 200);
});

test("logout-all revokes every token", async () => {
  const user = await api.createUser();
  const { token } = user;
  assert.equal((await api.request("POST", "/api/auth/logout-all", { token })).status, 200);
  assert.equal((await api.request("GET", "/api/user/profile", { token })).status, 401);
});

test("profile updates change only the fields sent", async () => {
  const user = await api.createUser("Original Name");
  const other = await api.createUser();
  const update = (body) => api.request("PUT", "/api/profile/update", { token: user.token, body });

  const res = await update({ phone: "12345", bio: "Hello" });
  assert.equal(res.status, 200);
  assert.equal(res.json.user.name, "Original Name");
  assert.equal(res.json.user.phone, "12345");
  assert.equal(res.json.user.bio, "Hello");
  assert.equal((await update({ name: "" })).status, 400);
  assert.equal((await update({ email: other.email })).status, 409);

  const body = { email: user.email, password: user.password };
  assert.equal((await api.request("POST", "/api/auth/login", { body })).status, 200);
});

test("Google login hands over a single-use code, not a token", async () => {
  const { location, code, exchange } = await googleLogin(googleProfile("g-1", "g1@example.com"));
  assert.equal(location.origin, "http://client.test");
  assert.equal(location.searchParams.has("token"), false);
  assert.equal(exchange.status, 200);
  assert.equal(exchange.json.user.provider, "google");
  assert.doesNotMatch(exchange.text, /googleId|password/);

  const replay = await api.request("POST", "/api/auth/google/exchange", {
    body: { code, nonce: NONCE },
  });
  assert.equal(replay.status, 400);
});

test("a Google code is useless in a browser that did not start the login", async () => {
  const { exchange } = await googleLogin(googleProfile("g-2", "g2@example.com"), {
    exchangeNonce: "a".repeat(43),
  });
  assert.equal(exchange.status, 400);
});

test("a Google callback without the matching state cookie is refused", async () => {
  useGoogleProfile(googleProfile("g-3", "g3@example.com"));
  const start = await api.request("GET", `/api/auth/google?nonce=${NONCE}`);
  const state = new URL(start.headers.get("location")).searchParams.get("state");
  const path = `/api/auth/google/callback?code=x&state=${state}`;
  for (const headers of [{}, { Cookie: `oauth_state=forged.${NONCE}` }]) {
    const res = await api.request("GET", path, { headers });
    assert.match(res.headers.get("location"), /\/login\?error=google_failed$/);
  }
  assert.equal(await User.countDocuments({ email: "g3@example.com" }), 0);
});

test("registering someone's email first does not give access to their account", async () => {
  const attacker = await api.createUser("Attacker");
  const { exchange } = await googleLogin(googleProfile("g-4", attacker.email));
  assert.equal(exchange.status, 200);
  assert.equal(exchange.json.user._id, attacker.id);

  const login = await api.request("POST", "/api/auth/login", {
    body: { email: attacker.email, password: attacker.password },
  });
  assert.equal(login.status, 400);
  const old = await api.request("GET", "/api/user/profile", { token: attacker.token });
  assert.equal(old.status, 401);
  const owner = await api.request("GET", "/api/user/profile", { token: exchange.json.token });
  assert.equal(owner.status, 200);
});

test("an unverified Google email is refused", async () => {
  const { location } = await googleLogin(googleProfile("g-5", "g5@example.com", false));
  assert.equal(location.searchParams.get("error"), "google_failed");
});
