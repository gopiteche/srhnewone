const mongoose = require("mongoose");

const referralSchema = new mongoose.Schema(
  {
    patientName: {
      type: String,
      required: true,
      trim: true
    },
    mobileNumber: {
      type: String,
      required: true,
      trim: true
    },
    address: {
      type: String,
      required: true,
      trim: true
    },
    doctor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Doctor",
      required: true
    },
    executor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Executor",
      required: true
    },
    remarks: {
      type: String,
      trim: true
    },
    status: {
  type: String,
  enum: [
    "Pending",
    "Follow-up",
    "Admitted",
    "Under Treatment",
    "Discharged"
  ],
  default: "Pending"
},
  },
  { timestamps: true }
);

module.exports = mongoose.model("Referral", referralSchema);
