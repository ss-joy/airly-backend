const path = require("path");
const prisma = require("../lib/prisma");

exports.storage = (req, res) => {
  const imagePath = path.join(__dirname, "../uploads", req.params.fileName);
  res.sendFile(imagePath);
};

exports.sendCvFiles = async (req, res) => {
  try {
    const cv = await prisma.uploadedCv.findFirst({
      where: { filePath: req.params.fileId },
    });
    if (!cv) {
      return res.status(404).json({
        message: "The cv file could not be found on our system",
      });
    }

    return res.sendFile(
      path.join(__dirname, "../uploads/job-applications", cv.filePath)
    );
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      message: "Something went wrong...",
    });
  }
};
