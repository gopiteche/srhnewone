const District = require("../models/district.model");
// Create district (NO duplicates, case-insensitive, trims spaces)
exports.createDistrict = async (req, res) => {
  try {
    let { districtName } = req.body;

    if (!districtName) {
      return res.json({ status: false, message: "districtName required" });
    }

    districtName = districtName.trim();

    const exists = await District.findOne({
      districtName: { $regex: `^${districtName}$`, $options: "i" }
    });

    if (exists) {
      return res.json({ status: false, message: "District already exists" });
    }

    const district = new District({ districtName });
    await district.save();

    res.json({ status: true, message: "District created", data: district });
  } catch (error) {
    res.json({ status: false, message: "Error creating district" });
  }
};


// Get all districts
exports.getDistricts = async (req, res) => {
  try {
    const districts = await District.find().sort({ districtName: 1 });
    res.json({ status: true, data: districts });
  } catch (error) {
    res.json({ status: false, message: "Error fetching districts" });
  }
};


// Update district
exports.updateDistrict = async (req, res) => {
  try {
    const { id } = req.params;
    const { districtName } = req.body;

    if (!districtName) {
      return res.json({ status: false, message: "districtName required" });
    }

    const exists = await District.findOne({ districtName, _id: { $ne: id } });
    if (exists) {
      return res.json({ status: false, message: "District already exists" });
    }

    const district = await District.findByIdAndUpdate(
      id,
      { districtName },
      { new: true }
    );

    if (!district) {
      return res.json({ status: false, message: "District not found" });
    }

    res.json({ status: true, message: "District updated", data: district });
  } catch (error) {
    res.json({ status: false, message: "Error updating district" });
  }
};

// Delete district
exports.deleteDistrict = async (req, res) => {
  try {
    const { id } = req.params;

    const district = await District.findByIdAndDelete(id);
    if (!district) {
      return res.json({ status: false, message: "District not found" });
    }

    res.json({ status: true, message: "District deleted" });
  } catch (error) {
    res.json({ status: false, message: "Error deleting district" });
  }
};
