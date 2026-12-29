process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test-secret-that-is-only-used-in-tests";
process.env.MONGO_URI = "mongodb://unused";
process.env.GOOGLE_CLIENT_ID = "test-client";
process.env.GOOGLE_CLIENT_SECRET = "test-secret";
process.env.CLIENT_URL = "http://client.test";
process.env.AUTH_RATE_LIMIT ||= "1000";
process.env.UPLOAD_RATE_LIMIT ||= "1000";

const http = require("http");
const mongoose = require("mongoose");
const { Server } = require("socket.io");
const { MongoMemoryServer } = require("mongodb-memory-server-core");

const app = require("../src/app");
const setupSocket = require("../src/realtime/socket");

const startApi = async () => {
  const mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()));

  const server = http.createServer(app);
  const io = new Server(server);
  setupSocket(io);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const url = `http://127.0.0.1:${server.address().port}`;

  const request = async (method, path, { token, body, headers } = {}) => {
    const isForm = body instanceof FormData;
    const response = await fetch(url + path, {
      method,
      redirect: "manual",
      headers: {
        ...(token && { Authorization: `Bearer ${token}` }),
        ...(body && !isForm && { "Content-Type": "application/json" }),
        ...headers,
      },
      body: isForm || body === undefined ? body : JSON.stringify(body),
    });
    const text = await response.text();
    let json = null;
    try {
      json = JSON.parse(text);
    } catch {
      // Not every response is JSON.
    }
    return { status: response.status, headers: response.headers, text, json };
  };

  let counter = 0;
  const createUser = async (name = "Test User") => {
    counter += 1;
    const email = `user${counter}@example.com`;
    const password = "correct-horse";
    await request("POST", "/api/auth/signup", { body: { name, email, password } });
    const { json } = await request("POST", "/api/auth/login", { body: { email, password } });
    return { id: json.user._id, token: json.token, email, password };
  };

  const stop = async () => {
    await io.close();
    await mongoose.disconnect();
    await mongo.stop();
  };

  return { url, request, createUser, stop };
};

// A one-page PDF containing the given lines.
const createPdf = (lines) => {
  const content = `BT /F1 12 Tf 14 TL 50 750 Td ${lines
    .map((line) => `(${line}) Tj T*`)
    .join(" ")} ET`;
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = objects.map((object, i) => {
    const offset = pdf.length;
    pdf += `${i + 1} 0 obj\n${object}\nendobj\n`;
    return offset;
  });
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  pdf += offsets.map((offset) => `${String(offset).padStart(10, "0")} 00000 n \n`).join("");
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return Buffer.from(pdf, "latin1");
};

module.exports = { startApi, createPdf };
