import { io } from "socket.io-client";
import { SERVER_URL } from "./config";

// Connected by App while a user is signed in. The server identifies the user by
// this token, so it is read again on every (re)connection.
const socket = io(SERVER_URL, {
  autoConnect: false,
  auth: (callback) => callback({ token: localStorage.getItem("token") }),
});

export default socket;
