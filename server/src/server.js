import { createServer } from "node:http";
import app from "./app.js";
import connectDatabase from "./config/db.js";
import { Server } from "socket.io";
import configureChatSocket from "./socket/chatSocket.js";
import { CLIENT_ORIGINS } from "./config/clientOrigins.js";

const port = Number(process.env.PORT) || 5000;
const host = process.env.HOST || "0.0.0.0";
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: CLIENT_ORIGINS,
    credentials: true,
  },
});

app.set("io", io);
configureChatSocket(io);

async function startServer() {
  if (!process.env.JWT_SECRET || Buffer.byteLength(process.env.JWT_SECRET) < 32) {
    throw new Error("JWT_SECRET must be set to at least 32 characters.");
  }

  await connectDatabase();

  httpServer.listen(port, host, () => {
    console.log(`La Vida Music API listening on ${host}:${port}`);
  });
}

startServer().catch((error) => {
  console.error("Failed to start La Vida Music API:", error.message);
  process.exitCode = 1;
});
