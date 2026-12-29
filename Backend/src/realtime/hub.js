// Lets controllers reach connected users without depending on the socket server.
let io = null;

const roomOf = (userId) => `user:${userId}`;

module.exports = {
  roomOf,
  setServer: (server) => {
    io = server;
  },
  emitToUser: (userId, event, payload) => {
    io?.to(roomOf(userId)).emit(event, payload);
  },
  // Ends every open connection of a user whose tokens have been revoked.
  disconnectUser: (userId) => {
    io?.in(roomOf(userId)).disconnectSockets(true);
  },
};
