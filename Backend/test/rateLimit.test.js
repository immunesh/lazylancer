process.env.AUTH_RATE_LIMIT = "3";
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { startApi } = require("./helpers");

let api;
before(async () => (api = await startApi()));
after(() => api.stop());

test("repeated logins are rate limited", async () => {
  const body = { email: "a@example.com", password: "guess-guess" };
  const statuses = [];
  for (let i = 0; i < 4; i += 1) {
    statuses.push((await api.request("POST", "/api/auth/login", { body })).status);
  }
  assert.deepEqual(statuses, [400, 400, 400, 429]);
});
