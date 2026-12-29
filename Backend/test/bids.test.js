const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { startApi } = require("./helpers");
const Portfolio = require("../src/models/portfolio.model");

let api;
before(async () => (api = await startApi()));
after(() => api.stop());

const createBid = (user, body) =>
  api.request("POST", "/api/bids", { token: user.token, body });

test("bids can be created, updated, listed with statistics and deleted", async () => {
  const user = await api.createUser();
  const { token } = user;
  const first = await createBid(user, {
    title: "Shop",
    platform: "Upwork",
    url: "https://example.com/job",
    amount: "250",
  });
  assert.equal(first.status, 201);
  assert.equal(first.json.status, "draft");
  assert.equal(first.json.amount, 250);
  await createBid(user, { title: "Blog", status: "lost" });

  const path = `/api/bids/${first.json._id}`;
  const updated = await api.request("PATCH", path, { token, body: { status: "won" } });
  assert.equal(updated.json.status, "won");
  assert.equal(updated.json.title, "Shop");

  const list = (await api.request("GET", "/api/bids", { token })).json;
  assert.equal(list.stats.total, 2);
  assert.equal(list.stats.winRate, 50);

  assert.equal((await api.request("DELETE", path, { token })).status, 200);
  assert.equal((await api.request("GET", "/api/bids", { token })).json.stats.total, 1);
});

test("bids belong to one user", async () => {
  const [owner, other] = [await api.createUser(), await api.createUser()];
  const { _id } = (await createBid(owner, { title: "Private" })).json;
  const path = `/api/bids/${_id}`;
  const { token } = other;
  assert.equal((await api.request("PATCH", path, { token, body: { title: "x" } })).status, 404);
  assert.equal((await api.request("DELETE", path, { token })).status, 404);
  assert.equal((await api.request("GET", "/api/bids", { token })).json.bids.length, 0);
  assert.equal((await api.request("GET", "/api/bids")).status, 401);
});

test("bid input is validated and the owner cannot be changed", async () => {
  const [user, other] = [await api.createUser(), await api.createUser()];
  const invalid = [
    {},
    { title: "x", url: "javascript:alert(1)" },
    { title: "x", amount: -1 },
    { title: "x", amount: { $gt: 0 } },
    { title: "x", status: "archived" },
  ];
  for (const body of invalid) {
    assert.equal((await createBid(user, body)).status, 400, JSON.stringify(body));
  }
  const bid = await createBid(user, { title: "Mine", userId: other.id });
  assert.equal(bid.json.userId, user.id);
});

test("proposals use only what the portfolio shows", async () => {
  const user = await api.createUser("Asha Rao");
  const draft = () =>
    api.request("POST", "/api/bids/proposal", {
      token: user.token,
      body: { jobTitle: "Shop", jobDescription: "We need React, Node.js and Docker." },
    });
  assert.equal((await draft()).status, 409);

  await Portfolio.create({
    userId: user.id,
    skills: ["react", "node"],
    projects: ["Inventory dashboard"],
    githubLinks: ["https://github.com/example"],
  });
  const { json } = await draft();
  assert.equal(json.matchScore, 67);
  assert.deepEqual(json.matchedSkills, ["react", "node"]);
  assert.deepEqual(json.missingSkills, ["docker"]);
  assert.match(json.proposal, /react and node/);
  assert.match(json.proposal, /Inventory dashboard/);
  assert.match(json.proposal, /Asha Rao/);
  assert.doesNotMatch(json.proposal, /docker/i);
});
