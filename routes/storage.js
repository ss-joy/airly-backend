const express = require("express");
const { storage, sendCvFiles } = require("../controllers/storage");
const router = express.Router();

router.get("/portfolio/images/:fileName", storage);

router.get("/job_response/files/:fileId", sendCvFiles);

module.exports = router;
