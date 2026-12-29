const http = require("http");
const net = require("net");
const dns = require("dns").promises;
const ipaddr = require("ipaddr.js");
const HttpError = require("../utils/httpError");

const CONNECT_TIMEOUT_MS = 10000;

const isPublicAddress = (address) => {
  try {
    // process() unwraps IPv4-mapped IPv6 such as ::ffff:127.0.0.1
    return ipaddr.process(address).range() === "unicast";
  } catch {
    return false;
  }
};

const defaultPolicy = {
  lookup: (hostname) => dns.lookup(hostname, { all: true }),
  isAllowedAddress: isPublicAddress,
  allowedPorts: [80, 443],
};

// Resolves a host once and returns an address that is safe to connect to.
const resolveAllowed = async (hostname, port, policy) => {
  if (!policy.allowedPorts.includes(Number(port))) {
    throw new HttpError(400, "This URL is not allowed");
  }

  const host = hostname.replace(/^\[|\]$/g, "");
  let addresses;
  if (net.isIP(host)) {
    addresses = [host];
  } else {
    try {
      addresses = (await policy.lookup(host)).map((entry) => entry.address);
    } catch {
      throw new HttpError(400, "Could not find that website");
    }
  }

  if (!addresses.length || !addresses.every(policy.isAllowedAddress)) {
    throw new HttpError(400, "This URL is not allowed");
  }
  return addresses[0];
};

const portOf = (url) => Number(url.port) || (url.protocol === "https:" ? 443 : 80);

const assertAllowedUrl = async (value, overrides = {}) => {
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new HttpError(400, "Enter a full URL, such as https://example.com");
  }
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) {
    throw new HttpError(400, "Only http and https URLs are allowed");
  }
  await resolveAllowed(url.hostname, portOf(url), { ...defaultPolicy, ...overrides });
  return url.href;
};

// A local proxy that the scraping browser sends all its traffic through.
//
// Checking only the submitted URL is not enough: the page can redirect, load
// frames, or change its DNS record between our check and the browser's request.
// Here the address that is checked is the address that is connected to.
const startEgressProxy = async (overrides = {}) => {
  const policy = { ...defaultPolicy, ...overrides };
  const sockets = new Set();

  const server = http.createServer(async (req, res) => {
    const refuse = (status) => {
      if (!res.headersSent) res.writeHead(status);
      res.end();
    };
    try {
      const url = new URL(req.url);
      if (url.protocol !== "http:") return refuse(403);
      const address = await resolveAllowed(url.hostname, portOf(url), policy);

      const headers = { ...req.headers };
      delete headers["proxy-connection"];
      const upstream = http.request(
        {
          host: address,
          port: portOf(url),
          method: req.method,
          path: url.pathname + url.search,
          headers,
          timeout: CONNECT_TIMEOUT_MS,
        },
        (response) => {
          res.writeHead(response.statusCode, response.headers);
          response.on("error", () => res.destroy());
          response.pipe(res);
        }
      );
      upstream.on("timeout", () => upstream.destroy());
      upstream.on("error", () => refuse(502));
      res.on("close", () => upstream.destroy());
      req.pipe(upstream);
    } catch {
      refuse(403);
    }
  });

  server.on("connect", async (req, client, head) => {
    client.on("error", () => client.destroy());
    try {
      const url = new URL(`http://${req.url}`);
      const port = Number(req.url.split(":").pop());
      const address = await resolveAllowed(url.hostname, port, policy);
      if (client.destroyed) return;

      const upstream = net.connect({ host: address, port });
      sockets.add(upstream);
      upstream.setTimeout(CONNECT_TIMEOUT_MS, () => upstream.destroy());
      upstream.on("connect", () => {
        upstream.setTimeout(0);
        client.write("HTTP/1.1 200 Connection Established\r\n\r\n");
        if (head.length) upstream.write(head);
        upstream.pipe(client);
        client.pipe(upstream);
      });
      upstream.on("error", () => client.destroy());
      upstream.on("close", () => {
        sockets.delete(upstream);
        client.destroy();
      });
      client.on("close", () => upstream.destroy());
    } catch {
      client.end("HTTP/1.1 403 Forbidden\r\n\r\n");
    }
  });

  server.on("connection", (socket) => {
    sockets.add(socket);
    socket.on("close", () => sockets.delete(socket));
  });
  server.on("clientError", (err, socket) => socket.destroy());

  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });

  return {
    port: server.address().port,
    close: () => {
      sockets.forEach((socket) => socket.destroy());
      return new Promise((resolve) => server.close(resolve));
    },
  };
};

module.exports = { assertAllowedUrl, startEgressProxy, isPublicAddress };
