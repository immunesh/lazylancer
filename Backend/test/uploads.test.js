const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const { startApi, createPdf } = require("./helpers");
const { removeAvatar } = require("../src/services/avatarStorage.service");

let api;
before(async () => (api = await startApi()));
after(() => api.stop());

const PNG = Buffer.from("89504e470d0a1a0a0000000d49484452", "hex");

const upload = (user, path, field, content, name, type) => {
  const body = new FormData();
  if (content) body.append(field, new Blob([content], { type }), name);
  return api.request("POST", path, { token: user.token, body });
};

const uploadResume = (user, content, name = "cv.pdf", type = "application/pdf") =>
  upload(user, "/api/portfolio/upload", "portfolio", content, name, type);

test("a resume is analysed and its text and file are not exposed", async () => {
  const user = await api.createUser();
  const pdf = createPdf([
    "Skills: React, Node.js and MongoDB",
    "Hotel booking platform",
    "Code: github.com/example/hotel",
  ]);
  const res = await uploadResume(user, pdf, "my-resume.pdf");
  assert.equal(res.status, 200, res.text);
  assert.deepEqual(res.json.skills, ["react", "node", "mongodb"]);
  assert.deepEqual(res.json.projects, ["Hotel booking platform"]);
  assert.deepEqual(res.json.githubLinks, ["https://github.com/example/hotel"]);

  const mine = await api.request("GET", "/api/portfolio/my", { token: user.token });
  assert.equal(mine.json.fileName, "my-resume.pdf");
  assert.equal(mine.json.extractedText, undefined);
  const stored = await fs.readdir("uploads").catch(() => []);
  assert.ok(!stored.some((file) => file.includes("my-resume")));
});

test("resume uploads are restricted", async () => {
  const user = await api.createUser();
  assert.equal((await uploadResume(user, "<script>", "x.html", "text/html")).status, 415);
  assert.equal((await uploadResume(user, "<script>", "x.pdf")).status, 415);
  assert.equal((await uploadResume(user, "%PDF-1.4 broken", "x.pdf")).status, 422);
  assert.equal((await uploadResume(user, Buffer.alloc(6 * 1024 * 1024), "x.pdf")).status, 413);
  assert.equal((await uploadResume(user, null)).status, 400);
});

test("internal and non-web portfolio URLs are refused", async () => {
  const user = await api.createUser();
  const urls = [
    "file:///etc/passwd",
    "http://localhost/",
    "http://127.0.0.1/",
    "http://2130706433/",
    "http://[::1]/",
    "http://[::ffff:127.0.0.1]/",
    "http://10.0.0.1/",
    "http://192.168.1.1/",
    "http://169.254.169.254/latest/meta-data/",
    "http://8.8.8.8:27017/",
    "javascript:alert(1)",
    "not a url",
  ];
  for (const portfolioUrl of urls) {
    const res = await api.request("POST", "/api/portfolio/upload", {
      token: user.token,
      body: { portfolioUrl },
    });
    assert.equal(res.status, 400, `${portfolioUrl} -> ${res.text}`);
  }
});

test("avatars are checked by content, renamed and served as images", async () => {
  const user = await api.createUser();
  const send = (content, name, type) =>
    upload(user, "/api/profile/avatar", "avatar", content, name, type);

  assert.equal((await send("<script>", "x.html", "text/html")).status, 415);
  assert.equal((await send("<svg onload=alert(1)>", "x.png", "image/png")).status, 415);
  assert.equal((await send(null)).status, 400);

  const first = await send(PNG, "../../evil.html", "image/png");
  assert.equal(first.status, 200);
  const { avatar } = first.json.user;
  assert.match(avatar, /\/uploads\/avatars\/[\da-f-]{36}\.png$/);

  const path = new URL(avatar).pathname;
  const served = await api.request("GET", path);
  assert.equal(served.status, 200);
  assert.equal(served.headers.get("content-type"), "image/png");
  assert.equal(served.headers.get("x-content-type-options"), "nosniff");

  const second = await send(PNG, "b.png", "image/png");
  assert.equal((await api.request("GET", path)).status, 404);
  await removeAvatar(second.json.user.avatar);
});

test("other uploaded files are not public", async () => {
  assert.equal((await api.request("GET", "/uploads/")).status, 404);
  assert.equal((await api.request("GET", "/uploads/avatars/..%2f..%2fpackage.json")).status, 404);
});
