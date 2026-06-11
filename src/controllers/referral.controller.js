const Referral = require("../models/referral.model");
const Doctor = require("../models/doctor.model");
const Executor = require("../models/executor.model");
const ExcelJS = require("exceljs");

// Create referral
exports.createReferral = async (req, res) => {
  try {
    const { patientName, mobileNumber, address, doctorId, remarks } = req.body;

    if (!patientName || !mobileNumber || !address || !doctorId) {
      return res.json({ status: false, message: "All fields are required" });
    }

    const doctor = await Doctor.findById(doctorId).populate("executor");
    if (!doctor || !doctor.executor) {
      return res.json({ status: false, message: "Doctor or executor not found" });
    }

    const referral = new Referral({
      patientName,
      mobileNumber,
      address,
      doctor: doctor._id,
      executor: doctor.executor._id,
      remarks,
      status: "Pending"
    });

    await referral.save();

    res.json({ status: true, data: referral });
  } catch (error) {
    res.json({ status: false, message: error.message });
  }
};

// List referrals
exports.getReferrals = async (req, res) => {
  try {
    // const referrals = await Referral.find()
    //   .populate("doctor", "hospitalName address")
    //   .populate("executor", "executorName")
    //   .sort({ createdAt: -1 });

    const referrals = await Referral.find()
  .populate({
    path: "doctor",
    populate: {
      path: "executor",
      populate: {
        path: "district"
      }
    }
  })
  .populate({
    path: "executor",
    populate: {
      path: "district"
    }
  })
  .sort({ createdAt: -1 });

    res.json({ status: true, data: referrals });
  } catch (error) {
    res.json({ status: false, message: error.message });
  }
};

// List Doctor referrals
exports.getDoctorReferrals = async (req, res) => {
  try {
    const doctorId = req.params.doctorId || req.user?._id;

    const referrals = await Referral.find({ doctor: doctorId })
      .populate("doctor", "hospitalName address")
      .populate("executor", "executorName district")
      .sort({ createdAt: -1 });

    res.json({ status: true, data: referrals });
  } catch (error) {
    res.json({ status: false, message: error.message, data: [] });
  }
};



// Update referral
exports.updateReferral = async (req, res) => {
  try {
    const { id } = req.params;
    const { patientName, mobileNumber, address, doctorId, remarks, status } = req.body;

    if (!patientName || !mobileNumber || !address || !doctorId) {
      return res.json({ status: false, message: "All fields are required" });
    }

    const doctor = await Doctor.findById(doctorId).populate("executor");
    if (!doctor || !doctor.executor) {
      return res.json({ status: false, message: "Doctor or executor not found" });
    }

    const updatedReferral = await Referral.findByIdAndUpdate(
      id,
      {
        patientName,
        mobileNumber,
        address,
        doctor: doctor._id,
        executor: doctor.executor._id,
        remarks,
        status
      },
      { new: true }
    );

    res.json({ status: true, data: updatedReferral });
  } catch (error) {
    res.json({ status: false, message: error.message });
  }
};

// Delete referral
exports.deleteReferral = async (req, res) => {
  try {
    const { id } = req.params;
    await Referral.findByIdAndDelete(id);
    res.json({ status: true, message: "Referral deleted" });
  } catch (error) {
    res.json({ status: false, message: error.message });
  }
};


// Search / List referrals (FIXED)
// exports.searchReferrals = async (req, res) => {
//   try {
//     const { districtId, executorId, month = "all", hospitalName } = req.query;

//     let query = {};
//     if (executorId) query.executor = executorId;

//     if (hospitalName) {
//       // const doctors = await Doctor.find({ doctorName: { $regex: doctorName, $options: "i" } }).select("_id");
//       const doctors = await Doctor.find({
//         hospitalName: { $regex: hospitalName, $options: "i" }
//       }).select("_id");
//       if (!doctors.length) return res.json({ status: false, message: "No doctors found", data: [] });
//       query.doctor = { $in: doctors.map(d => d._id) };
//     }

//     const now = new Date();
//     let start = null, end = null;
//     if (month !== "all") {
//       if (month === "current") {
//         start = new Date(now.getFullYear(), now.getMonth(), 1);
//         end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
//       } else if (month === "last") {
//         start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
//         end = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);
//       } else if (month === "previous") {
//         start = new Date(0);
//         end = new Date(now.getFullYear(), now.getMonth() - 1, 0, 23, 59, 59);
//       }
//     }

//     let referrals = await Referral.find(query)
//       .populate({
//         path: "doctor",
//         select: "hospitalName address executor",
//         populate: { path: "executor", select: "executorName district", populate: { path: "district", select: "districtName" } }
//       })
//       .populate("executor", "executorName district")
//       .sort({ createdAt: -1 });

//     if (districtId) referrals = referrals.filter(r => r.executor?.district?._id?.toString() === districtId);
//     if (start && end) referrals = referrals.filter(r => { const c = new Date(r.createdAt); return c >= start && c <= end; });

//     res.json({ status: true, data: referrals });
//   } catch (error) {
//     res.json({ status: false, message: "Error fetching referrals", error: error.message, data: [] });
//   }
// };

exports.searchReferrals = async (req, res) => {
  try {
    const {
      search = "",
      doctorId,
      executorId,
      filter,
      customDate,
      startDate,
      endDate,
      page = 1,
      limit = 10,
    } = req.query;

    const query = {};

    if (doctorId) {
      query.doctor = doctorId;
    }

    if (executorId) {
      query.executor = executorId;
    }

    const now = new Date();

    if (filter === "today") {
      const start = new Date();
      start.setHours(0, 0, 0, 0);

      const end = new Date();
      end.setHours(23, 59, 59, 999);

      query.createdAt = {
        $gte: start,
        $lte: end,
      };
    }

    if (filter === "week") {
      const start = new Date();
      start.setDate(now.getDate() - now.getDay());
      start.setHours(0, 0, 0, 0);

      const end = new Date(start);
      end.setDate(start.getDate() + 6);
      end.setHours(23, 59, 59, 999);

      query.createdAt = {
        $gte: start,
        $lte: end,
      };
    }

    if (filter === "month") {
      query.createdAt = {
        $gte: new Date(now.getFullYear(), now.getMonth(), 1),
        $lte: new Date(
          now.getFullYear(),
          now.getMonth() + 1,
          0,
          23,
          59,
          59
        ),
      };
    }

    if (filter === "lastMonth") {
      query.createdAt = {
        $gte: new Date(now.getFullYear(), now.getMonth() - 1, 1),
        $lte: new Date(
          now.getFullYear(),
          now.getMonth(),
          0,
          23,
          59,
          59
        ),
      };
    }

    if (filter === "previousMonth") {
      query.createdAt = {
        $gte: new Date(now.getFullYear(), now.getMonth() - 2, 1),
        $lte: new Date(
          now.getFullYear(),
          now.getMonth() - 1,
          0,
          23,
          59,
          59
        ),
      };
    }

    if (filter === "custom" && customDate) {
      const start = new Date(customDate);
      start.setHours(0, 0, 0, 0);

      const end = new Date(customDate);
      end.setHours(23, 59, 59, 999);

      query.createdAt = {
        $gte: start,
        $lte: end,
      };
    }

    if (filter === "range" && startDate && endDate) {
      const start = new Date(startDate);
      start.setHours(0, 0, 0, 0);

      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);

      query.createdAt = {
        $gte: start,
        $lte: end,
      };
    }

    let referrals = await Referral.find(query)
      .populate("doctor")
      .populate("executor")
      .sort({ createdAt: -1 });

    if (search.trim()) {
      const value = search.toLowerCase();

      referrals = referrals.filter(
        (r) =>
          r.patientName?.toLowerCase().includes(value) ||
          r.mobileNumber?.includes(value) ||
          r.address?.toLowerCase().includes(value) ||
          r.doctor?.doctorName?.toLowerCase().includes(value) ||
          r.doctor?.hospitalName?.toLowerCase().includes(value) ||
          r.executor?.executorName?.toLowerCase().includes(value)
      );
    }

    const total = referrals.length;

    const paginated = referrals.slice(
      (Number(page) - 1) * Number(limit),
      Number(page) * Number(limit)
    );

    res.json({
      status: true,
      data: paginated,
      total,
      page: Number(page),
      totalPages: Math.ceil(total / Number(limit)),
    });
  } catch (error) {
    res.json({
      status: false,
      message: error.message,
    });
  }
};


exports.exportReferrals = async (req, res) => {
  try {
    const {
      search,
      doctorId,
      executorId,
      filter,
      customDate,
      startDate,
      endDate,
    } = req.query;

    const query = {};

    if (doctorId) {
      query.doctor = doctorId;
    }

    if (executorId) {
      query.executor = executorId;
    }

    if (search) {
      query.$or = [
        { patientName: { $regex: search, $options: "i" } },
        { mobileNumber: { $regex: search, $options: "i" } },
        { address: { $regex: search, $options: "i" } },
        { remarks: { $regex: search, $options: "i" } },
      ];
    }

    const now = new Date();

    switch (filter) {
      case "today":
        query.createdAt = {
          $gte: new Date(now.setHours(0, 0, 0, 0)),
          $lte: new Date(now.setHours(23, 59, 59, 999)),
        };
        break;

      case "week": {
        const start = new Date();
        start.setDate(start.getDate() - start.getDay());
        start.setHours(0, 0, 0, 0);

        const end = new Date(start);
        end.setDate(end.getDate() + 6);
        end.setHours(23, 59, 59, 999);

        query.createdAt = {
          $gte: start,
          $lte: end,
        };
        break;
      }

      case "month":
        query.createdAt = {
          $gte: new Date(now.getFullYear(), now.getMonth(), 1),
          $lte: new Date(
            now.getFullYear(),
            now.getMonth() + 1,
            0,
            23,
            59,
            59,
            999
          ),
        };
        break;

      case "lastMonth":
        query.createdAt = {
          $gte: new Date(now.getFullYear(), now.getMonth() - 1, 1),
          $lte: new Date(
            now.getFullYear(),
            now.getMonth(),
            0,
            23,
            59,
            59,
            999
          ),
        };
        break;

      case "previousMonth":
        query.createdAt = {
          $gte: new Date(now.getFullYear(), now.getMonth() - 2, 1),
          $lte: new Date(
            now.getFullYear(),
            now.getMonth() - 1,
            0,
            23,
            59,
            59,
            999
          ),
        };
        break;

      case "custom":
        if (customDate) {
          const start = new Date(customDate);
          start.setHours(0, 0, 0, 0);

          const end = new Date(customDate);
          end.setHours(23, 59, 59, 999);

          query.createdAt = {
            $gte: start,
            $lte: end,
          };
        }
        break;

      case "range":
        if (startDate || endDate) {
          query.createdAt = {};

          if (startDate) {
            query.createdAt.$gte = new Date(startDate);
          }

          if (endDate) {
            const end = new Date(endDate);
            end.setHours(23, 59, 59, 999);
            query.createdAt.$lte = end;
          }
        }
        break;
    }

    const referrals = await Referral.find(query)
      .populate("doctor")
      .populate("executor")
      .sort({ createdAt: -1 });

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet("Referral Report");

    worksheet.columns = [
      { header: "Patient Name", key: "patientName", width: 25 },
      { header: "Mobile", key: "mobileNumber", width: 20 },
      { header: "Address", key: "address", width: 30 },
      { header: "Doctor", key: "doctor", width: 25 },
      { header: "Executor", key: "executor", width: 25 },
      { header: "Status", key: "status", width: 20 },
      { header: "Remarks", key: "remarks", width: 30 },
      { header: "Date", key: "date", width: 20 },
    ];

    referrals.forEach((r) => {
      worksheet.addRow({
        patientName: r.patientName || "",
        mobileNumber: r.mobileNumber || "",
        address: r.address || "",
        doctor:
          r.doctor?.hospitalName ||
          r.doctor?.doctorName ||
          "",
        executor: r.executor?.executorName || "",
        status: r.status || "",
        remarks: r.remarks || "",
        date: new Date(r.createdAt).toLocaleDateString(),
      });
    });

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );

    res.setHeader(
      "Content-Disposition",
      "attachment; filename=Referral_Report.xlsx"
    );

    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Export failed",
    });
  }
};
// Export referrals (FIXED download)
// exports.exportReferrals = async (req, res) => {
//   try {
//     const { districtId, executorId, month = "all", hospitalName } = req.query;

//     let query = {};
//     if (executorId) query.executor = executorId;

//     if (hospitalName) {
//       const doctors = await Doctor.find({
//         hospitalName: {
//           $regex: hospitalName
//           , $options: "i"
//         }
//       }).select("_id");
//       query.doctor = { $in: doctors.map(d => d._id) };
//     }

//     const now = new Date();
//     let start = null, end = null;

//     if (month !== "all") {
//       if (month === "current") {
//         start = new Date(now.getFullYear(), now.getMonth(), 1);
//         end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
//       } else if (month === "last") {
//         start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
//         end = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);
//       } else if (month === "previous") {
//         start = new Date(0);
//         end = new Date(now.getFullYear(), now.getMonth() - 1, 0, 23, 59, 59);
//       }
//     }

//     let referrals = await Referral.find(query)
//       .populate({
//         path: "doctor",
//         populate: {
//           path: "executor",
//           populate: { path: "district" }
//         }
//       })
//       .populate("executor")
//       .sort({ createdAt: -1 });

//     if (districtId)
//       referrals = referrals.filter(
//         r => r.executor?.district?._id?.toString() === districtId
//       );

//     if (start && end)
//       referrals = referrals.filter(r => {
//         const c = new Date(r.createdAt);
//         return c >= start && c <= end;
//       });

//     const exportData = referrals.map(r => ({
//       patientName: r.patientName,
//       mobileNumber: r.mobileNumber,
//       address: r.address,
//       status: r.status || "Pending",
//       hospitalName: r.doctor?.hospitalName || "",
//       doctorAddress: r.doctor?.address || "",
//       executorName: r.executor?.executorName || "",
//       districtName: r.executor?.district?.districtName || "",
//       remarks: r.remarks || "",
//       createdAt: r.createdAt
//     }));

//     const workbook = new ExcelJS.Workbook();
//     const worksheet = workbook.addWorksheet("Referrals");

//     if (exportData.length) {
//       worksheet.columns = Object.keys(exportData[0]).map(key => ({
//         header: key,
//         key
//       }));
//       worksheet.addRows(exportData);
//     }

//     res.status(200);
//     res.setHeader(
//       "Content-Type",
//       "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
//     );
//     res.setHeader(
//       "Content-Disposition",
//       "attachment; filename=referrals.xlsx"
//     );

//     const buffer = await workbook.xlsx.writeBuffer();
//     res.end(buffer);
//   } catch (error) {
//     res.json({ status: false, message: error.message });
//   }
// };



