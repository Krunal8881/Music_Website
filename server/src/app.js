import "dotenv/config";
import adminRoutes from "./routes/adminRoutes.js";
import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import authRoutes from "./routes/authRoutes.js";
import demoRoutes from "./routes/demoRoutes.js";
import messageRoutes from "./routes/messageRoutes.js";
import projectRoutes from "./routes/projectRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import {
  ARTIST_UPLOADS_DIR,
  ASSETS_DIR,
  UPLOADS_DIR,
} from "./config/localAudioStorage.js";
import { CLIENT_ORIGINS } from "./config/clientOrigins.js";

const app = express();

app.use(
  cors({
    origin: CLIENT_ORIGINS,
    credentials: true,
  }),
);
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(
  "/assets/artists",
  express.static(ARTIST_UPLOADS_DIR, { dotfiles: "deny", index: false }),
);
app.use("/assets", express.static(ASSETS_DIR, { dotfiles: "deny", index: false }));
app.use("/uploads", express.static(UPLOADS_DIR, { dotfiles: "deny", index: false }));

app.get("/api/health", (_request, response) => {
  response.json({ status: "ok", service: "sound-stage-api" });
});

app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/demos", demoRoutes);
app.use("/api/users", userRoutes);
app.use("/api/projects", projectRoutes);
app.use("/api/messages", messageRoutes);

app.use((_request, response) => {
  response.status(404).json({ message: "Route not found" });
});

app.use((error, _request, response, _next) => {
  console.error(error);
  if (error.name === "MulterError") {
    const status = error.code === "LIMIT_FILE_SIZE" ? 413 : 400;
    const message =
      error.code === "LIMIT_FILE_SIZE"
        ? error.field === "photo"
          ? "Profile photo must be 5 MB or smaller."
          : "Audio file must be 20 MB or smaller."
        : error.field === "photo"
          ? "Invalid profile photo upload."
          : "Invalid audio upload.";
    return response.status(status).json({ message });
  }

  if (error.code === 11000) {
    const message = error.keyPattern?.email
      ? "An account with that email already exists."
      : "A record with the provided value already exists.";
    return response.status(409).json({ message });
  }

  const status =
    error.status ||
    (error.name === "ValidationError" ? 400 : 500);
  const message =
    status === 500 ? "Internal server error" : error.message;
  return response.status(status).json({ message });
});

export default app;
