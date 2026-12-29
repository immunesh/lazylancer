const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");

const BROWSERS = [
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
];
process.env.PUPPETEER_EXECUTABLE_PATH ||= BROWSERS.find((path) => fs.existsSync(path)) || "";
const skip = !process.env.PUPPETEER_EXECUTABLE_PATH && "no Chrome found";

const scrapePortfolio = require("../src/services/portfolioScraper.service");

// "Public" pages are served on 127.0.0.1 and the "internal" service on ::1.
// The test policy allows only the first address.
let site;
let internal;
let internalHits = 0;
let policy;

const listen = (server, host) =>
  new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, host, () => resolve(server.address().port));
  });

before(async () => {
  internal = http.createServer((req, res) => {
    internalHits += 1;
    res.end("INTERNAL SECRET");
  });
  const internalPort = await listen(internal, "::1");
  const internalUrl = `http://[::1]:${internalPort}/`;

  site = http.createServer((req, res) => {
    if (req.url === "/redirect") {
      res.writeHead(302, { Location: internalUrl });
      return res.end();
    }
    if (req.url === "/missing") {
      res.writeHead(404);
      return res.end("Not here");
    }
    res.setHeader("Content-Type", "text/html");
    res.end(`<h1>React developer</h1>
      <a href="https://github.com/example/app">code</a>
      <iframe src="${internalUrl}"></iframe>
      <iframe src="http://localhost:${internalPort}/"></iframe>
      <img src="${internalUrl}">
      <script>
        fetch("${internalUrl}", { mode: "no-cors" }).catch(() => {});
        new WebSocket("ws://[::1]:${internalPort}/");
      </script>`);
  });
  const sitePort = await listen(site, "127.0.0.1");

  const hosts = { "site.test": "127.0.0.1", localhost: "::1" };
  policy = {
    sitePort,
    allowedPorts: [sitePort, internalPort],
    isAllowedAddress: (address) => address === "127.0.0.1",
    lookup: async (host) => {
      if (!hosts[host]) throw new Error("not found");
      return [{ address: hosts[host] }];
    },
  };
});

after(() => {
  site.close();
  internal.close();
});

test("a public page is read without reaching internal services", { skip }, async () => {
  const page = await scrapePortfolio(`http://site.test:${policy.sitePort}/`, policy);
  assert.match(page.text, /React developer/);
  assert.deepEqual(page.links, ["https://github.com/example/app"]);
  assert.doesNotMatch(page.text, /INTERNAL/);
  assert.equal(internalHits, 0);
});

test("redirects to internal services are blocked", { skip }, async () => {
  const url = `http://site.test:${policy.sitePort}/redirect`;
  await assert.rejects(scrapePortfolio(url, policy), { status: 422 });
  assert.equal(internalHits, 0);
});

test("a host that changes its address after the check is blocked", { skip }, async () => {
  let lookups = 0;
  const rebinding = {
    ...policy,
    lookup: async () => {
      lookups += 1;
      return [{ address: lookups === 1 ? "127.0.0.1" : "::1" }];
    },
  };
  const url = `http://rebind.test:${policy.allowedPorts[1]}/`;
  await assert.rejects(scrapePortfolio(url, rebinding), { status: 422 });
  assert.ok(lookups > 1);
  assert.equal(internalHits, 0);
});

test("error pages are reported and the browser slot is released", { skip }, async () => {
  const url = `http://site.test:${policy.sitePort}/missing`;
  for (let i = 0; i < 3; i += 1) {
    await assert.rejects(scrapePortfolio(url, policy), { status: 422 });
  }
});
