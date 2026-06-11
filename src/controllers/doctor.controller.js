const Doctor = require("../models/doctor.model");
const Executor = require("../models/executor.model");
const Referral = require("../models/referral.model");
const District = require("../models/district.model");
const ExcelJS = require("exceljs");
const mongoose = require("mongoose");

// Create Doctor
exports.createDoctor = async (req, res) => {
  try {
    const { doctorName, mobileNumber, email, address, specialization, executorId } = req.body;

    if (!doctorName || !mobileNumber || !email || !address || !specialization || !executorId) {
      return res.json({ status: false, message: "All fields are required" });
    }

    // Check if executor exists
    const executor = await Executor.findById(executorId);
    if (!executor) {
      return res.json({ status: false, message: "Executor not found" });
    }

    const doctor = new Doctor({
      doctorName,
      mobileNumber,
      email,
      address,
      specialization,
      executor: executorId
    });

    await doctor.save();

    res.json({ status: true, message: "Doctor created", data: doctor });
  } catch (error) {
    res.json({ status: false, message: "Error creating doctor", error: error.message });
  }
};

exports.getDoctors = async (req, res) => {
  try {
    const doctors = await Doctor.find()
      .populate("executor", "executorName")
      .sort({ doctorName: 1 });

    // const referrals = await Referral.find();
    const referrals = await Referral.find({
  status: {
  $in: ["Admitted", "Under Treatment", "Discharged"]
}
});
    const now = new Date();
    const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const currentMonthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);

    const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);

    const previousEnd = new Date(now.getFullYear(), now.getMonth() - 1, 0, 23, 59, 59);

    const doctorCounts = {};

    referrals.forEach(r => {
      const docId = r.doctor.toString();
      const created = new Date(r.createdAt);

      if (!doctorCounts[docId]) {
        doctorCounts[docId] = { currentMonth: 0, lastMonth: 0, previous: 0 };
      }

      if (created >= currentMonthStart && created <= currentMonthEnd) {
        doctorCounts[docId].currentMonth += 1;
      } else if (created >= lastMonthStart && created <= lastMonthEnd) {
        doctorCounts[docId].lastMonth += 1;
      } else if (created <= previousEnd) {
        doctorCounts[docId].previous += 1;
      }
    });

    const dataWithCounts = doctors.map(d => {
      const docObj = d.toObject();
      docObj.count = doctorCounts[d._id.toString()] || { currentMonth: 0, lastMonth: 0, previous: 0 };
      return docObj;
    });

    res.json({ status: true, data: dataWithCounts });
  } catch (error) {
    res.json({ status: false, message: "Error fetching doctors", error: error.message });
  }
};

// Update Doctor
exports.updateDoctor = async (req, res) => {
  try {
    const { id } = req.params;
    const { doctorName, mobileNumber, email, address, specialization, executorId } = req.body;

    if (!doctorName || !mobileNumber || !email || !address || !specialization || !executorId) {
      return res.json({ status: false, message: "All fields are required" });
    }

    const executor = await Executor.findById(executorId);
    if (!executor) {
      return res.json({ status: false, message: "Executor not found" });
    }

    const doctor = await Doctor.findByIdAndUpdate(
      id,
      { doctorName, mobileNumber, email, address, specialization, executor: executorId },
      { new: true }
    );

    if (!doctor) {
      return res.json({ status: false, message: "Doctor not found" });
    }

    res.json({ status: true, message: "Doctor updated", data: doctor });
  } catch (error) {
    res.json({ status: false, message: "Error updating doctor", error: error.message });
  }
};

// Delete Doctor
exports.deleteDoctor = async (req, res) => {
  try {
    const { id } = req.params;

    const doctor = await Doctor.findByIdAndDelete(id);
    if (!doctor) {
      return res.json({ status: false, message: "Doctor not found" });
    }

    res.json({ status: true, message: "Doctor deleted" });
  } catch (error) {
    res.json({ status: false, error: error.message });
  }
};

exports.searchDoctors = async (req, res) => {
  try {
    const { districtId, executorId, month } = req.query;

    // Build doctor query
    let doctorQuery = {};
    if (executorId) doctorQuery.executor = executorId;

    const doctors = await Doctor.find(doctorQuery)
      .populate("executor", "executorName district")
      .sort({ doctorName: 1 });

    // Get all referrals
    // const referrals = await Referral.find().populate("doctor", "_id createdAt");
   const referrals = await Referral.find({
  status: {
  $in: ["Admitted", "Under Treatment", "Discharged"]
},
}).populate("doctor", "_id createdAt");

    const now = new Date();
    const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const currentMonthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
    const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);
    const previousEnd = new Date(now.getFullYear(), now.getMonth() - 1, 0, 23, 59, 59);

    const data = doctors.map(d => {
      if (districtId && (!d.executor.district || d.executor.district.toString() !== districtId)) return null;

      const counts = { currentMonth: 0, lastMonth: 0, previous: 0 };
      referrals.forEach(r => {
        if (!r.doctor) return;
        if (r.doctor._id.toString() !== d._id.toString()) return;
        const created = new Date(r.createdAt);
        if (created >= currentMonthStart && created <= currentMonthEnd) counts.currentMonth++;
        else if (created >= lastMonthStart && created <= lastMonthEnd) counts.lastMonth++;
        else if (created <= previousEnd) counts.previous++;
      });

      if (month && month !== "all") {
        if (month === "current" && counts.currentMonth === 0) return null;
        if (month === "last" && counts.lastMonth === 0) return null;
        if (month === "previous" && counts.previous === 0) return null;
      }

      const docObj = d.toObject();
      docObj.count = counts;
      return docObj;
    }).filter(Boolean);

    res.json({ status: true, data });
  } catch (error) {
    res.json({ status: false, message: "Error fetching doctors", error: error.message, data: [] });
  }
};

// Doctor Login & Get Referral Summary
exports.doctorLogin = async (req, res) => {
  try {
    const { email, mobileNumber } = req.body;

    if (!email || !mobileNumber) {
      return res.json({ status: false, message: "Email and mobile number required" });
    }

    const doctor = await Doctor.findOne({ email, mobileNumber })
      .populate("executor", "executorName district");

    if (!doctor) {
      return res.json({ status: false, message: "Invalid doctor credentials" });
    }

    // const referrals = await Referral.find({ doctor: doctor._id });
    const referrals = await Referral.find({
  doctor: doctor._id,
  status: {
  $in: ["Admitted", "Under Treatment", "Discharged"]
}
});

    const now = new Date();
    const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const currentMonthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
    const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);
    const previousEnd = new Date(now.getFullYear(), now.getMonth() - 1, 0, 23, 59, 59);

    const count = { currentMonth: 0, lastMonth: 0, previous: 0 };

    referrals.forEach(r => {
      const created = new Date(r.createdAt);
      if (created >= currentMonthStart && created <= currentMonthEnd) count.currentMonth++;
      else if (created >= lastMonthStart && created <= lastMonthEnd) count.lastMonth++;
      else if (created <= previousEnd) count.previous++;
    });

    res.json({
      status: true,
      message: "Doctor login success",
      data: {
        doctorId: doctor._id,
        doctorName: doctor.doctorName,
        address: doctor.address,
        specialization: doctor.specialization,
        executor: doctor.executor,
        referralCount: count,
        referrals
      }
    });

  } catch (error) {
    res.json({ status: false, message: "Doctor login error", error: error.message });
  }
};

exports.exportDoctors = async (req, res) => {
  try {
    const { districtId, executorId, month = "all" } = req.query;

    let doctorQuery = {};
    if (executorId) doctorQuery.executor = executorId;

    const doctors = await Doctor.find(doctorQuery)
      .populate("executor", "executorName district")
      .sort({ doctorName: 1 });

    // const referrals = await Referral.find().populate("doctor", "_id createdAt");
    const referrals = await Referral.find({
  status: {
    $in: ["Admitted", "Under Treatment", "Discharged"]
  }
}).populate("doctor", "_id createdAt");

    const now = new Date();
    const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const currentMonthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
    const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);
    const previousEnd = new Date(now.getFullYear(), now.getMonth() - 1, 0, 23, 59, 59);

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet("Doctors");

    sheet.columns = [
      { header: "Doctor Name", key: "doctorName", width: 30 },
      { header: "Address", key: "address", width: 70 },
      { header: "Executor", key: "executorName", width: 25 },
      { header: "Current Month", key: "currentMonth", width: 15 },
      { header: "Last Month", key: "lastMonth", width: 15 },
      { header: "Previous", key: "previous", width: 15 },
      { header: "Status", key: "status", width: 15 },
    ];

    doctors.forEach(d => {
      if (districtId && (!d.executor.district || d.executor.district.toString() !== districtId)) return;

      const counts = { currentMonth: 0, lastMonth: 0, previous: 0 };
      referrals.forEach(r => {
        if (!r.doctor) return;
        if (r.doctor._id.toString() !== d._id.toString()) return;
        const created = new Date(r.createdAt);
        if (created >= currentMonthStart && created <= currentMonthEnd) counts.currentMonth++;
        else if (created >= lastMonthStart && created <= lastMonthEnd) counts.lastMonth++;
        else if (created <= previousEnd) counts.previous++;
      });

      if (month && month !== "all") {
        if (month === "current" && counts.currentMonth === 0) return;
        if (month === "last" && counts.lastMonth === 0) return;
        if (month === "previous" && counts.previous === 0) return;
      }

      let statusColor = "";
      if (month === "current") statusColor = counts.currentMonth > 0 ? "green" : "red";
      else if (month === "last") statusColor = counts.lastMonth > 0 ? "blue" : "red";
      else if (month === "previous") statusColor = counts.previous > 0 ? "red" : "red";
      else {
        if (counts.currentMonth > 0) statusColor = "green";
        else if (counts.lastMonth > 0) statusColor = "blue";
        else if (counts.previous > 0) statusColor = "red";
        else statusColor = "red";
      }

      const row = sheet.addRow({
        doctorName: d.doctorName,
        address: d.address,
        executorName: d.executor.executorName,
        currentMonth: counts.currentMonth,
        lastMonth: counts.lastMonth,
        previous: counts.previous,
        status: ""
      });

      const statusCell = row.getCell("status");
      if (statusColor === "green") statusCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF00FF00" } };
      else if (statusColor === "blue") statusCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0000FF" } };
      else if (statusColor === "red") statusCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFF0000" } };

      statusCell.border = {
        top: { style: "thin", color: { argb: "FF000000" } },
        left: { style: "thin", color: { argb: "FF000000" } },
        bottom: { style: "thin", color: { argb: "FF000000" } },
        right: { style: "thin", color: { argb: "FF000000" } },
      };
    });


    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.setHeader("Content-Disposition", `attachment; filename=doctors.xlsx`);

    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    console.error(error);
    res.status(500).json({ status: false, message: "Error exporting doctors", error: error.message });
  }
};


exports.importDoctors = async (req, res) => {
  try {
    const { executorId } = req.body;

    if (!executorId) {
      return res.json({
        status: false,
        message: "Executor ID is required"
      });
    }

    if (!req.file) {
      return res.json({
        status: false,
        message: "Excel file is required"
      });
    }

    // Check executor
    const executor = await Executor.findById(executorId)
      .populate("district", "districtName");

    if (!executor) {
      return res.json({
        status: false,
        message: "Executor not found"
      });
    }

    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.readFile(req.file.path);

    const sheet = workbook.worksheets[0];

    let imported = 0;
    let updated = 0;
    let skipped = 0;

    for (let i = 2; i <= sheet.rowCount; i++) {
      const row = sheet.getRow(i);

      const districtName = row.getCell(2).value
        ? row.getCell(2).value.toString().trim()
        : "";

      const hospitalName = row.getCell(3).value
        ? row.getCell(3).value.toString().trim()
        : "";

      const address = row.getCell(4).value
        ? row.getCell(4).value.toString().trim()
        : "";

      const area = row.getCell(5).value
        ? row.getCell(5).value.toString().trim()
        : "";

      const googleCell = row.getCell(6).value;

      let googleMapLink = "";

      if (typeof googleCell === "object" && googleCell?.hyperlink) {
        googleMapLink = googleCell.hyperlink;
      } else if (googleCell) {
        googleMapLink = googleCell.toString().trim();
      }

      // Skip empty rows
      if (!hospitalName) {
        skipped++;
        continue;
      }

      // District check from DB
      const district = await District.findOne({
        districtName: {
          $regex: new RegExp(`^${districtName}$`, "i")
        }
      });

      if (!district) {
        skipped++;
        continue;
      }

      // Executor district match check
      if (
        !executor.district ||
        executor.district._id.toString() !== district._id.toString()
      ) {
        skipped++;
        continue;
      }

      // Full duplicate check
      const existingDoctor = await Doctor.findOne({
        hospitalName,
        address,
        area,
        googleMapLink,
        districtName,
        executor: executorId
      });

      // Exact same data -> skip
      if (existingDoctor) {
        skipped++;
        continue;
      }

      // Check hospital already exists under executor
      const alreadyDoctor = await Doctor.findOne({
        hospitalName,
        executor: executorId
      });

      // Update existing with new data
      if (alreadyDoctor) {
        alreadyDoctor.address = address || alreadyDoctor.address;
        alreadyDoctor.area = area || alreadyDoctor.area;
        alreadyDoctor.googleMapLink =
          googleMapLink || alreadyDoctor.googleMapLink;
        alreadyDoctor.districtName =
          districtName || alreadyDoctor.districtName;

        await alreadyDoctor.save();

        updated++;
      } else {
        // New insert
        await Doctor.create({
          hospitalName,
          address,
          area,
          googleMapLink,
          districtName,
          executor: executorId
        });

        imported++;
      }
    }

    res.json({
      status: true,
      message: "Doctor import completed",
      imported,
      updated,
      skipped
    });

  } catch (error) {
    res.json({
      status: false,
      message: "Error importing doctors",
      error: error.message
    });
  }
};


exports.getDoctorStatusCounts = async (req, res) => {
  try {
    const { doctorId } = req.params;

    const counts = await Referral.aggregate([
      {
        $match: {
          doctor: new mongoose.Types.ObjectId(doctorId),
        },
      },
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
        },
      },
    ]);

    const result = {
      Pending: 0,
      Followup: 0,
      Admitted: 0,
      "Under Treatment": 0,
      Discharged: 0,
    };

    counts.forEach((item) => {
      result[item._id] = item.count;
    });

    res.json({
      status: true,
      data: result,
    });
  } catch (error) {
    res.json({
      status: false,
      message: "Error fetching status counts",
      error: error.message,
    });
  }
};


exports.getDoctorReferrals = async (req, res) => {
  try {
    const { doctorId } = req.params;
    const { filter, startDate, endDate, custom } = req.query;

    const query = {
      doctor: doctorId,
    };

    const now = new Date();
    let dateFilter = null;

    const parseDMY = (val, startOfDay = true) => {
      const [d, m, y] = val.split("/");
      return startOfDay
        ? new Date(y, m - 1, d, 0, 0, 0)
        : new Date(y, m - 1, d, 23, 59, 59);
    };

    // FIX: direct range (your API case)
    if (startDate && endDate) {
      dateFilter = {
        $gte: parseDMY(startDate, true),
        $lte: parseDMY(endDate, false),
      };
    }

    else if (filter === "today") {
      const start = new Date();
      start.setHours(0, 0, 0, 0);

      const end = new Date();
      end.setHours(23, 59, 59, 999);

      dateFilter = { $gte: start, $lte: end };
    }

    else if (filter === "week") {
      const start = new Date();
      start.setDate(now.getDate() - 6);
      start.setHours(0, 0, 0, 0);

      const end = new Date();
      end.setHours(23, 59, 59, 999);

      dateFilter = { $gte: start, $lte: end };
    }

    else if (filter === "month") {
      const start = new Date(now.getFullYear(), now.getMonth(), 1);
      const end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);

      dateFilter = { $gte: start, $lte: end };
    }

    else if (filter === "lastMonth") {
      const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const end = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);

      dateFilter = { $gte: start, $lte: end };
    }

    else if (filter === "previousMonth") {
      const start = new Date(now.getFullYear(), now.getMonth() - 2, 1);
      const end = new Date(now.getFullYear(), now.getMonth() - 1, 0, 23, 59, 59, 999);

      dateFilter = { $gte: start, $lte: end };
    }

    // FIX: custom single date
    else if (filter === "custom" && custom) {
      const start = parseDMY(custom, true);
      const end = parseDMY(custom, false);

      dateFilter = { $gte: start, $lte: end };
    }

    else if (filter && filter !== "all") {
      return res.json({
        status: false,
        message: "Invalid filter",
      });
    }

    if (dateFilter) {
      query.createdAt = dateFilter;
    }

    const referrals = await Referral.find(query)
      .populate({
        path: "doctor",
        populate: {
          path: "executor",
          populate: {
            path: "district",
          },
        },
      })
      .populate({
        path: "executor",
        populate: {
          path: "district",
        },
      })
      .sort({ createdAt: -1 });

    return res.json({
      status: true,
      count: referrals.length,
      data: referrals,
    });

  } catch (error) {
    return res.json({
      status: false,
      message: error.message,
    });
  }
};