const mongoose = require("mongoose");

const connectDB = async () => {
  try {
    // await mongoose.connect("mongodb://54.146.28.151:27017/doctor_referral");
    await mongoose.connect("mongodb://54.90.5.134:27017/doctor_referral");
    // await mongoose.connect("mongodb://localhost:27017/doctor_referral");
    console.log("MongoDB connected (local)");
  } catch (error) {
    console.log("MongoDB connection failed");
    console.error(error);
    process.exit(1);
  }
};

module.exports = connectDB;
