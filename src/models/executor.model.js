const mongoose = require("mongoose");

const executorSchema = new mongoose.Schema(
  {
    executorName: {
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
    district: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "District",
      required: true
    },
    status: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Executor", executorSchema);
