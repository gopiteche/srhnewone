const Executor = require("../models/executor.model");
const District = require("../models/district.model");

// Create Executor
exports.createExecutor = async (req, res) => {
  try {
    const { executorName, mobileNumber, address, districtId } = req.body;

    if (!executorName || !mobileNumber || !address || !districtId) {
      return res.json({ status: false, message: "All fields are required" });
    }

    // Check if district exists
    const district = await District.findById(districtId);
    if (!district) {
      return res.json({ status: false, message: "District not found" });
    }

    const executor = new Executor({
      executorName,
      mobileNumber,
      address,
      district: districtId
    });

    await executor.save();

    res.json({ status: true, message: "Executor created", data: executor });
  } catch (error) {
    res.json({ status: false, message: "Error creating executor", error: error.message });
  }
};

// List all Executors (with district name)
exports.getExecutors = async (req, res) => {
  try {
    const executors = await Executor.find()
      .populate("district", "districtName") // get districtName
      .sort({ executorName: 1 });

    res.json({ status: true, data: executors });
  } catch (error) {
    res.json({ status: false, message: "Error fetching executors", error: error.message });
  }
};

// Update Executor
exports.updateExecutor = async (req, res) => {
  try {
    const { id } = req.params;
    const { executorName, mobileNumber, address, districtId } = req.body;

    if (!executorName || !mobileNumber || !address || !districtId) {
      return res.json({ status: false, message: "All fields are required" });
    }

    const district = await District.findById(districtId);
    if (!district) {
      return res.json({ status: false, message: "District not found" });
    }

    const executor = await Executor.findByIdAndUpdate(
      id,
      {
        executorName: executorName.trim(),
        mobileNumber,
        address,
        district: districtId,
      },
      { new: true }
    ).populate("district", "districtName");

    if (!executor) {
      return res.json({ status: false, message: "Executor not found" });
    }

    res.json({ status: true, message: "Executor updated", data: executor });
  } catch (error) {
    res.json({ status: false, message: "Error updating executor" });
  }
};


// Delete Executor
exports.deleteExecutor = async (req, res) => {
  try {
    const { id } = req.params;

    const executor = await Executor.findByIdAndDelete(id);
    if (!executor) {
      return res.json({ status: false, message: "Executor not found" });
    }

    res.json({ status: true, message: "Executor deleted" });
  } catch (error) {
    res.json({ status: false, message: "Error deleting executor" });
  }
};


// Search Executors by district
exports.searchExecutors = async (req, res) => {
  try {
    const { districtId } = req.query;
    let query = {};
    if (districtId) query.district = districtId;

    const executors = await Executor.find(query)
      .populate("district", "districtName")
      .sort({ executorName: 1 });

    res.json({ status: true, data: executors });
  } catch (error) {
    res.json({ status: false, message: "Error searching executors", error: error.message, data: [] });
  }
};

