const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const compression = require("compression");

const authRoutes = require("./routes/authRoutes");
const projectRoutes = require("./routes/projectRoutes");
const taskRoutes = require("./routes/taskRoutes");
const employeeRoutes = require("./routes/employeeRoutes");
const notesRoutes = require("./routes/notesRoutes");
const documentRoutes = require("./routes/documentRoutes");
const recordingRoutes = require("./routes/recordingRoutes");
const defineRoutes = require("./routes/defineRoutes");
const configRoutes = require("./routes/configRoutes");
const reportRoutes = require("./routes/reportRoutes");
const userRoutes = require("./routes/userRoutes");
const { authenticate, authorize } = require("./middleware/auth");
const { runMigrations } = require("./utils/runMigrations");
const { runSecurityBootstrap } = require("./utils/securityBootstrap");

dotenv.config();

const app = express();

const allowedOrigins = (process.env.CORS_ORIGIN || "http://localhost:3000,http://127.0.0.1:3000")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(helmet());
app.use(compression());
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
  })
);
app.use(
  rateLimit({
    windowMs: Number(process.env.RATE_LIMIT_WINDOW_MS || 15 * 60 * 1000),
    limit: Number(process.env.RATE_LIMIT_MAX || 300),
    standardHeaders: true,
    legacyHeaders: false,
  })
);
app.use(express.json({ limit: process.env.JSON_BODY_LIMIT || "1mb" }));

app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/auth", authRoutes);
app.use("/api/users", authenticate, authorize("Admin"), userRoutes);
app.use("/api/projects", authenticate, authorize("Admin", "Manager", "HR", "Employee"), projectRoutes);
app.use("/api/tasks", authenticate, authorize("Admin", "Manager", "HR", "Employee"), taskRoutes);
app.use("/api/employees", authenticate, authorize("Admin", "HR"), employeeRoutes);
app.use("/api/notes", authenticate, authorize("Admin", "Manager", "HR", "Employee"), notesRoutes);
app.use("/api/documents", authenticate, authorize("Admin", "Manager", "HR", "Employee"), documentRoutes);
app.use("/api/recordings", authenticate, authorize("Admin", "Manager", "HR", "Employee"), recordingRoutes);
app.use("/api/define", authenticate, authorize("Admin", "Manager", "HR", "Employee"), defineRoutes);
app.use("/api/config", authenticate, authorize("Admin"), configRoutes);
app.use("/api/reports", authenticate, authorize("Admin", "Manager", "HR"), reportRoutes);

app.get("/", (req, res) => {
  res.send("PM Cockpit Backend Running");
});

app.use((err, req, res, next) => {
  if (err.name === "MulterError" || err.message?.includes("File type") || err.message?.includes("File MIME")) {
    return res.status(400).json({ error: err.message });
  }

  console.error(err);
  res.status(500).json({ error: "Internal server error" });
});

const PORT = Number(process.env.PORT || 5000);

(async () => {
  await runMigrations();
  await runSecurityBootstrap();

  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
})();



