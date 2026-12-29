const express = require("express");
const {
  createCareer,
  getAllSkill,
  addNewSkill,
  getAllCareer,
  deleteCareerById,
  updateCarrerById,
  recordJobResponse,
  getAllCareerFormResponse,
  getAllCareerForAdmin,
  saveApplicantCvFile,
  deleteCvById,
} = require("../controllers/careers");
const { uploadJobApplications } = require("../middleware/storage.middleware");

const router = express.Router();

router.get("/careers/admin", getAllCareerForAdmin);

router.get("/careers", getAllCareer);

router.patch("/careers", updateCarrerById);

router.delete("/careers/:id", deleteCareerById);

router.post("/careers/create", createCareer);

router.post("/careers/response", recordJobResponse);

router.get("/careers/response", getAllCareerFormResponse);

router.post(
  "/careers/response/cv",
  uploadJobApplications.single("cv"),
  saveApplicantCvFile
);

router.delete("/careers/response/cv/:cvFilePath", deleteCvById);

router.get("/careers/skills", getAllSkill);

router.post("/careers/skills", addNewSkill);

module.exports = router;
