const express = require("express");
const mongoose = require("mongoose");
const dotenv = require("dotenv");
const cors = require("cors");
const path = require("path");

dotenv.config();

// Ensure JWT secret is present (helpful error message). For local development
// allow a clear warning and a fallback so developers don't get the obscure
// "secretOrPrivateKey must have a value" runtime error.
if (!process.env.JWT_SECRET) {
  if (process.env.NODE_ENV !== "production") {
    console.warn(
      "WARNING: JWT_SECRET is not set. Using an insecure development fallback.\n" +
        "Set JWT_SECRET in your .env or environment for proper security."
    );
    process.env.JWT_SECRET = "dev-secret-change-me";
  } else {
    console.error(
      "ERROR: JWT_SECRET is not set. The server cannot start in production without it."
    );
    process.exit(1);
  }
}

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 5000;

// Import routes
const clientRoutes = require("./routes/clientRoutes");
const staffRoutes = require("./routes/staffRoutes");
const serviceRoutes = require("./routes/serviceRoutes");
const membershipRoutes = require("./routes/membershipRoutes");
const billRoutes = require("./routes/billRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const clientMembershipServiceRoutes = require("./routes/clientMembershipServiceRoutes");
const authRoutes = require("./routes/authRoutes");

app.use("/api/clients", clientRoutes);
app.use("/api/staff", staffRoutes);
app.use("/api/services", serviceRoutes);
app.use("/api/memberships", membershipRoutes);
app.use("/api/bills", billRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/client-membership-services", clientMembershipServiceRoutes);
// auth routes (login/register/me)
app.use("/api/auth", authRoutes);

async function start() {
  try {
    const mongoUri = process.env.MONGO_URI;
    if (!mongoUri) throw new Error("MONGO_URI is not set in .env");
    await mongoose.connect(mongoUri, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log("Connected to MongoDB");

    app.listen(PORT, () => {
      console.log(`Server listening on port ${PORT}`);
    });
  } catch (err) {
    console.error("Failed to start server", err);
    process.exit(1);
  }
}

start();
