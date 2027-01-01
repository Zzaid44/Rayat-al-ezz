import "dotenv/config";
import express from "express";
import cors from "cors";
import router from "./src/router/api.js";
const app = express();
app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:5173" }));
app.use(express.json({ limit: "20kb" }));
app.use((req, res, next) => {
  req.body ??= {};
  next();
});
app.use("/api", router);
app.use((req, res) => res.status(404).json({ message: "Unknown route" }));
app.use((err, req, res, next) => {
  if (err.code === 11000 || err.name === "VersionError")
    return res
      .status(409)
      .json({ message: "Duplicate or outdated record. Refresh and retry." });
  if (
    ["ValidationError", "CastError"].includes(err.name) ||
    err.type === "entity.parse.failed"
  )
    return res.status(400).json({ message: "Check all fields and values" });
  res
    .status(err.status || 500)
    .json({ message: err.status ? err.message : "Server error" });
});
export default app;
