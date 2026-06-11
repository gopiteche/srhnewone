const express = require("express");
const connectDB = require("./src/config/db");
const cors = require("cors");

const districtRoutes = require("./src/routes/district.routes");
const executorRoutes = require("./src/routes/executor.routes");
const doctorRoutes = require("./src/routes/doctor.routes");
const referralRoutes = require("./src/routes/referral.routes");

const app = express();

connectDB();
app.use(cors());
app.use(express.json());

// Routes
app.use("/api/district", districtRoutes);
app.use("/api/executor", executorRoutes);
app.use("/api/doctor", doctorRoutes);
app.use("/api/referral", referralRoutes);

app.get("/", (req, res) => {
  res.send("Doctor Referral Backend Running");
});

const PORT = 5000;
app.listen(PORT, () => {
  console.log("Server running on port 5000");
});
