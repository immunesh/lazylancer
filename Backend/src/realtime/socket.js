const User = require("../models/user.model");
const authenticateToken = require("../utils/authenticateToken");
const { isObjectId } = require("../utils/validate");
const { roomOf, setServer } = require("./hub");

const setPresence = async (userId, fields) => {
  try {
    await User.updateOne({ _id: userId }, fields);
  } catch (error) {
    console.error("Could not update presence:", error.message);
  }
};

const setupSocket = (io) => {
  setServer(io);

  // userId -> number of open connections, because a user can have several tabs.
  const connections = new Map();

  // The user comes from the token. Nothing the client says about its own
  // identity is used anywhere below.
  io.use(async (socket, next) => {
    try {
      const user = await authenticateToken(socket.handshake.auth?.token);
      if (!user) return next(new Error("Unauthorized"));
      socket.data.userId = String(user._id);
      next();
    } catch (error) {
      console.error("Socket authentication failed:", error.message);
      next(new Error("Server error"));
    }
  });

  io.on("connection", (socket) => {
    const { userId } = socket.data;
    socket.join(roomOf(userId));

    const count = (connections.get(userId) || 0) + 1;
    connections.set(userId, count);
    if (count === 1) {
      setPresence(userId, { isOnline: true });
      socket.broadcast.emit("userOnline", userId);
    }
    socket.emit("onlineUsers", [...connections.keys()]);

    ["typing", "stopTyping"].forEach((event) => {
      socket.on(event, (payload) => {
        const receiver = payload?.receiver;
        if (isObjectId(receiver)) {
          io.to(roomOf(receiver)).emit(event, { sender: userId });
        }
      });
    });

    socket.on("disconnect", () => {
      const remaining = connections.get(userId) - 1;
      if (remaining > 0) {
        connections.set(userId, remaining);
        return;
      }
      connections.delete(userId);
      setPresence(userId, { isOnline: false, lastSeen: new Date() });
      io.emit("userOffline", userId);
    });
  });
};

module.exports = setupSocket;
