const mongoose = require("mongoose");

const doctorSchema = new mongoose.Schema(
  {
    doctorName: {
      type: String,
      trim: true
    },
    mobileNumber: {
      type: String,
      trim: true
    },
    email: {
      type: String,
      trim: true,
      // unique: true
    },
    address: {
      type: String,
      trim: true
    },
    specialization: {
      type: String,
      trim: true
    },
    area: {
      type: String,
      trim: true
    },
    googleMapLink: {
      type: String,
      trim: true
    },
    districtName: {
      type: String,
      trim: true
    },
    hospitalName: {
      type: String,
      trim: true
    },
    executor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Executor",
      required: true
    },
    status: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Doctor", doctorSchema);
