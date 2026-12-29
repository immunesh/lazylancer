const http = require("http");
const { Server } = require("socket.io");

const env = require("./src/config/env");
const app = require("./src/app");
const connectDb = require("./src/config/db");
const User = require("./src/models/user.model");
const setupSocket = require("./src/realtime/socket");

const start = async () => {
  env.assertRequired();
  await connectDb();
  console.log("Connected to db");

  // Nobody is connected yet; clear what a crash may have left behind.
  await User.updateMany({ isOnline: true }, { isOnline: false });

  const server = http.createServer(app);
  setupSocket(
    new Server(server, {
      cors: { origin: env.clientUrl },
      maxHttpBufferSize: 10 * 1024,
    })
  );

  server.listen(env.port, () => {
    console.log(`Server running on ${env.serverUrl}`);
  });
};

start().catch((error) => {
  console.error("Could not start the server:", error.message);
  process.exit(1);
});
