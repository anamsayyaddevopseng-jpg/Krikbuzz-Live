
import matchRoutes from "./routes/matchRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import http from "http";
import mongoose from "mongoose";
import { Server } from "socket.io";
import { simulateBall } from "./services/simulator.js";

dotenv.config();

const app = express();
const server = http.createServer(app);

app.use(cors({
  origin: process.env.CLIENT_URL
}));

app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/matches", matchRoutes);

const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL,
    methods: ["GET", "POST"]
  }
});

app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "Krikbuzz Live backend is running!",
    database: mongoose.connection.readyState === 1
      ? "Connected"
      : "Disconnected"
  });
});

io.on("connection", (socket) => {
  console.log("User connected:", socket.id);

  socket.on("disconnect", () => {
    console.log("User disconnected:", socket.id);
  });
});

const PORT = process.env.PORT || 5000;

server.listen(PORT, "0.0.0.0", async () => {
  console.log(`Krikbuzz Live server running on port ${PORT}`);

  try {
    await mongoose.connect(process.env.MONGODB_URI, {
      dbName: "krikbuzz",
      serverSelectionTimeoutMS: 10000
    });

    console.log("MongoDB connected successfully!");

    // Automatic ball simulator - every 3 seconds
    setInterval(() => {
      simulateBall(io);
    }, 3000);

  } catch (error) {
    console.error("MongoDB connection failed:", error.message);
  }
});
