const multer = require("multer");
const path = require("path");
const { v4 } = require("uuid");

const storageForJobApplications = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, path.join(path.dirname(__dirname), "uploads", "job-applications"));
  },
  filename: function (req, file, cb) {
    cb(null, v4() + "-" + Date.now() + "-" + file.originalname);
  },
});

const limitInMB = 50;
exports.uploadJobApplications = multer({
  storage: storageForJobApplications,
  fileFilter: (req, file, cb) => {
    if (file.mimetype !== "application/pdf") {
      cb(null, false);
    } else cb(null, true);
  },
  limits: { fileSize: limitInMB * 1024 * 1024 },
});

/**
 * Airly forms
 */
const storageForAirlyFormFileUploads = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(
      null,
      path.join(path.dirname(__dirname), "uploads", "airly-form-file-uploads")
    );
  },
  filename: function (req, file, cb) {
    const fileName = v4() + path.extname(file.originalname);
    cb(null, fileName, "");
  },
});

exports.uploadAirlyFormsFiles = multer({
  storage: storageForAirlyFormFileUploads,
});
