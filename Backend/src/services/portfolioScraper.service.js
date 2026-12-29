/* global document -- page.evaluate() callbacks run inside the browser */
const HttpError = require("../utils/httpError");
const { assertAllowedUrl, startEgressProxy } = require("./egressProxy.service");

const NAVIGATION_TIMEOUT_MS = 20000;
const SETTLE_TIMEOUT_MS = 3000;
const MAX_TEXT_LENGTH = 200000;
const MAX_CONCURRENT = 2;

let running = 0;

const readPage = async (browser, url) => {
  const page = await browser.newPage();
  page.setDefaultTimeout(NAVIGATION_TIMEOUT_MS);

  let response;
  try {
    response = await page.goto(url, {
      waitUntil: "load",
      timeout: NAVIGATION_TIMEOUT_MS,
    });
  } catch {
    throw new HttpError(422, "That website could not be loaded");
  }
  if (!response || !response.ok()) {
    throw new HttpError(422, "That website could not be loaded");
  }

  // Let client-rendered pages finish. Pages that never go quiet are read as is.
  await page
    .waitForNetworkIdle({ idleTime: 500, timeout: SETTLE_TIMEOUT_MS })
    .catch(() => {});

  return page.evaluate((maxLength) => ({
    text: (document.body?.innerText || "").slice(0, maxLength),
    links: Array.from(document.querySelectorAll("a[href]"), (a) => a.href).slice(0, 2000),
  }), MAX_TEXT_LENGTH);
};

// Returns the visible text and link targets of a public web page.
const scrapePortfolio = async (url, policy) => {
  const target = await assertAllowedUrl(url, policy);

  if (running >= MAX_CONCURRENT) {
    throw new HttpError(503, "The analyser is busy. Please try again in a minute.");
  }

  running += 1;
  let proxy;
  let browser;
  try {
    proxy = await startEgressProxy(policy);
    const { default: puppeteer } = await import("puppeteer");
    browser = await puppeteer.launch({
      headless: true,
      args: [
        `--proxy-server=http://127.0.0.1:${proxy.port}`,
        // Chrome skips the proxy for localhost unless told otherwise.
        "--proxy-bypass-list=<-loopback>",
        "--force-webrtc-ip-handling-policy=disable_non_proxied_udp",
        "--disable-quic",
      ],
    });
    return await readPage(browser, target);
  } finally {
    running -= 1;
    await browser?.close().catch(() => {});
    await proxy?.close();
  }
};

module.exports = scrapePortfolio;
