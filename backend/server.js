import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";
import path from "path";

import authRoutes from "./routes/authRoutes.js";
import moodRoutes from "./routes/moodRoutes.js";
import resourceRoutes from "./routes/resourceRoutes.js";
import supportRoutes from "./routes/supportRoutes.js";
import aiChatRoutes from "./routes/aiChatRoutes.js";
import studentProfileRoutes from "./routes/studentProfileRoutes.js";
import consentRoutes from "./routes/consentRoutes.js";
import privacyRoutes from "./routes/privacyRoutes.js";
import assessmentRoutes from "./routes/assessmentRoutes.js";
import journalRoutes from "./routes/journalRoutes.js";
import wellnessPlanRoutes from "./routes/wellnessPlanRoutes.js";

// Import seed function
import { seedAssessments } from "./seed.js";
import SupportRequest from "./models/SupportRequest.js";
import { ensureSupportRequestIndexes } from "./services/supportIndexMigration.js";

dotenv.config();
const app = express();

app.use(cors());
app.use(express.json());

// MongoDB connection with automatic seeding
mongoose
  .connect(process.env.MONGO_URI || "mongodb://localhost:27017/mentalhealth")
  .then(async () => {
    console.log("MongoDB connected");
    
    // Automatically seed assessments on startup
    try {
      await seedAssessments();
      console.log("✅ Assessment seeding completed");
    } catch (error) {
      console.error("⚠️ Assessment seeding failed:", error.message);
    }

    // Calls and in-person sessions share appointment slots; make sure the
    // database enforces that, replacing the older in-person-only index.
    try {
      await ensureSupportRequestIndexes(SupportRequest);
    } catch (error) {
      console.error("⚠️ Support request index update failed:", error.message);
    }
  })
  .catch((err) => console.error("MongoDB connection error:", err));


app.use("/api/auth", authRoutes);
app.use("/api/mood", moodRoutes);
app.use("/api/resources", resourceRoutes);
app.use("/api/support", supportRoutes);
app.use("/api/ai-chat", aiChatRoutes);
app.use("/api/students", studentProfileRoutes);
app.use("/api/consents", consentRoutes);
app.use("/api/privacy", privacyRoutes);
app.use("/api/assessments", assessmentRoutes);
app.use("/api/journal", journalRoutes);
app.use("/api/wellness-plan", wellnessPlanRoutes);


if (process.env.NODE_ENV === "production") {
  app.use(express.static("../frontend/dist"));

  app.get("*", (req, res) => {
    res.sendFile(path.resolve("../frontend/dist/index.html"));
  });
}

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
