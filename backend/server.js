import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import crypto from "crypto";
import path from "path";
import { fileURLToPath } from "url";
import { connectDB } from "./lib/db.js";
import authRoutes from "./routes/auth.js";
import userRoutes from "./routes/users.js";
import courseRoutes from "./routes/courses.js";
import doubtRoutes from "./routes/doubts.js";
import notificationRoutes from "./routes/notifications.js";
import synapseRoutes from "./routes/synapse.js";
import "dotenv/config";

if (!process.env.JWT_SECRET) {
  process.env.JWT_SECRET = crypto.randomBytes(64).toString("hex");
  console.log("Generated random JWT_SECRET for this session.");
} else {
  console.log("Using JWT_SECRET from environment.");
}

const app = express();

app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    credentials: true,
  }),
);

app.use(express.json());
app.use(cookieParser());

const PORT = process.env.PORT || 5002;

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/courses", courseRoutes);
app.use("/api/doubts", doubtRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/synapse", synapseRoutes);

// ===== frontend static files for Render deployment =====
// const __filename = fileURLToPath(import.meta.url);
// const __dirname = path.dirname(__filename);
// app.use(express.static(path.join(__dirname, '../frontend/dist')));
// app.get('*', (req, res, next) => {
//   if (req.originalUrl.startsWith('/api')) return next();
//   res.sendFile(path.join(__dirname, '../frontend/dist/index.html'));
// });
// =======================================================================

app.use((req, res) => {
  res.status(404).json({ msg: "Route not found" });
});

app.use((err, req, res, next) => {
  console.error(err.stack);

  if (err?.code === "LIMIT_FILE_SIZE") {
    return res
      .status(413)
      .json({ msg: "Video too large. Max allowed is 250MB." });
  }

  if (err?.message?.includes("Only video files are allowed")) {
    return res.status(400).json({ msg: err.message });
  }

  res.status(500).json({ msg: "Server error", error: err.message });
});

const startServer = async () => {
  try {
    await connectDB();
    app.listen(PORT, () => {
      console.log(`Server is running on port: ${PORT}`);
    });
  } catch (error) {
    console.error("Error connecting to the database:", error);
    process.exit(1);
  }
};

startServer();
