
import { io } from "socket.io-client";

const socket = io(
  "https://gpstrackersystem-production-3e30.up.railway.app",
  {
    autoConnect: false,
    transports: ["websocket"],
  }
);

// Connect using the latest JWT.
export const connectSocket = () => {
  const token = localStorage.getItem("token");

  if (!token) {
    console.warn("Socket connection skipped: JWT not found");
    return;
  }

  socket.auth = { token };

  if (!socket.connected) {
    socket.connect();
  }
};

// Disconnect when the user logs out.
export const disconnectSocket = () => {
  socket.disconnect();
};

export default socket;


