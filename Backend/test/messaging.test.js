const { test, before, after, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const { once } = require("node:events");
const { setTimeout: delay } = require("node:timers/promises");
const { io: connect } = require("socket.io-client");
const { startApi } = require("./helpers");

let api;
const clients = [];
before(async () => (api = await startApi()));
afterEach(() => clients.splice(0).forEach((client) => client.close()));
after(() => api.stop());

const open = (token) => {
  const client = connect(api.url, {
    auth: { token },
    transports: ["websocket"],
    forceNew: true,
    reconnection: false,
  });
  clients.push(client);
  return client;
};

const openReady = async (token) => {
  const client = open(token);
  const [online] = await once(client, "onlineUsers");
  return { client, online };
};

const send = (from, to, message = "hello") =>
  api.request("POST", "/api/messages", {
    token: from.token,
    body: { receiver: to.id, message },
  });

test("sockets need a valid token", async () => {
  for (const token of [undefined, "nonsense", { $ne: null }]) {
    const [error] = await once(open(token), "connect_error");
    assert.equal(error.message, "Unauthorized");
  }
});

test("a user cannot join as someone else or forge messages", async () => {
  const [alice, bob, eve] = [await api.createUser(), await api.createUser(), await api.createUser()];
  const { client: bobSocket } = await openReady(bob.token);
  const { client: eveSocket } = await openReady(eve.token);

  const received = { bob: [], eve: [] };
  bobSocket.on("receiveMessage", (message) => received.bob.push(message));
  eveSocket.on("receiveMessage", (message) => received.eve.push(message));

  eveSocket.emit("join", bob.id);
  eveSocket.emit("sendMessage", { sender: alice.id, receiver: bob.id, message: "forged" });
  await delay(100);
  assert.equal((await send(alice, bob, "real")).status, 201);
  await delay(200);

  assert.deepEqual(received.bob.map((m) => m.message), ["real"]);
  assert.equal(received.bob[0].sender, alice.id);
  assert.deepEqual(received.eve, []);
});

test("typing events carry the real sender", async () => {
  const [alice, bob] = [await api.createUser(), await api.createUser()];
  const { client: aliceSocket } = await openReady(alice.token);
  const { client: bobSocket } = await openReady(bob.token);
  const typing = once(bobSocket, "typing");
  aliceSocket.emit("typing", { sender: "someone-else", receiver: bob.id });
  assert.deepEqual((await typing)[0], { sender: alice.id });
});

test("malformed socket events do not crash the server", async () => {
  const user = await api.createUser();
  const { client } = await openReady(user.token);
  for (const event of ["join", "sendMessage", "seen", "typing", "stopTyping"]) {
    client.emit(event);
    client.emit(event, null);
    client.emit(event, "not-an-id");
    client.emit(event, { receiver: { $ne: null } });
  }
  await delay(200);
  assert.equal(client.connected, true);
  assert.equal((await api.request("GET", "/")).status, 200);
});

test("presence handles several tabs", async () => {
  const [alice, bob] = [await api.createUser(), await api.createUser()];
  const { client: bobSocket } = await openReady(bob.token);
  const first = await openReady(alice.token);
  const second = await openReady(alice.token);
  assert.ok(first.online.includes(bob.id));

  const offline = [];
  bobSocket.on("userOffline", (id) => offline.push(id));
  first.client.close();
  await delay(150);
  assert.deepEqual(offline, []);
  second.client.close();
  await delay(150);
  assert.deepEqual(offline, [alice.id]);
});

test("revoking tokens closes open sockets", async () => {
  const user = await api.createUser();
  const { client } = await openReady(user.token);
  const closed = once(client, "disconnect");
  await api.request("POST", "/api/auth/logout-all", { token: user.token });
  await closed;
});

test("only the receiver can mark messages as seen", async () => {
  const [alice, bob, eve] = [await api.createUser(), await api.createUser(), await api.createUser()];
  const { conversationId } = (await send(alice, bob)).json;
  const markSeen = (user, id) =>
    api.request("PUT", "/api/messages/seen", { token: user.token, body: { conversationId: id } });
  const isSeen = async () =>
    (await api.request("GET", `/api/messages/${bob.id}`, { token: alice.token })).json[0].seen;

  assert.equal((await markSeen(eve, conversationId)).status, 404);
  assert.equal((await markSeen(eve, { $ne: null })).status, 400);
  assert.equal((await markSeen(alice, conversationId)).status, 200);
  assert.equal(await isSeen(), false);

  const { client } = await openReady(alice.token);
  const notified = once(client, "messageSeen");
  assert.equal((await markSeen(bob, conversationId)).status, 200);
  assert.deepEqual((await notified)[0], { conversationId, sender: alice.id });
  assert.equal(await isSeen(), true);
});

test("message input is validated", async () => {
  const [alice, bob] = [await api.createUser(), await api.createUser()];
  const cases = [
    [{ id: "f".repeat(24) }, "hi", 404],
    [{ id: "bad" }, "hi", 400],
    [alice, "hi", 400],
    [bob, "   ", 400],
    [bob, "x".repeat(2001), 400],
    [bob, { text: "hi" }, 400],
  ];
  for (const [to, message, status] of cases) {
    assert.equal((await send(alice, to, message)).status, status);
  }
  const res = await api.request("GET", "/api/messages/bad", { token: alice.token });
  assert.equal(res.status, 400);
});

test("other users' email addresses stay private", async () => {
  const [alice, bob] = [await api.createUser(), await api.createUser()];
  await send(alice, bob);
  for (const path of ["/api/user", "/api/messages/conversations"]) {
    const res = await api.request("GET", path, { token: alice.token });
    assert.equal(res.status, 200);
    assert.ok(res.text.includes(bob.id));
    assert.doesNotMatch(res.text, /@example\.com|password/);
  }
});
