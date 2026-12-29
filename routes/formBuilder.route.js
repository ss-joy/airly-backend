const express = require("express");
const router = express.Router();

const {
  createForm,
  getAllForm,
  deleteFormFieldByFormIdAndFieldId,
  createFormFieldByFormId,
  updateFormFieldsByFormId,
  copyFormField,
  getCareerForm,
  recordFormResponse,
  deleteFormByFormId,
  getFormById,
  deleteFormResponseByResponseId,
  getFormResponseByFormId,
  updateRadioAndCheckBoxTextByFormIdAndFieldId,
  deleteRadioOrCheckboxOption,
  saveRadioAndCheckboxSorting,
  addRadioOrCheckboxByFormIdAndFieldId,
  handleFormFieldByFormId,
  saveUploadedFile,
  deleteUploadedFile,
  sendUploadedFormBuilderFile,
  //todo
  // registerAsCareerForm,
} = require("../controllers/formBuilder.controller");
const { uploadAirlyFormsFiles } = require("../middleware/storage.middleware");

router.route("/form-builder").get(getAllForm).post(createForm);

router.get("/form-builder/career", getCareerForm);

router
  .route("/form-builder/:formId")
  .get(getFormById)
  .delete(deleteFormByFormId);

router.post("/form-builder/response", recordFormResponse);

router
  .route("/form-builder/response/file-uploads")
  .post(
    uploadAirlyFormsFiles.single("airly-form-file-upload"),
    saveUploadedFile
  );

router.get(
  "/form-builder/files/get-uploaded-file",
  sendUploadedFormBuilderFile
);

router.delete("/form-builder/response/file-uploads/delete", deleteUploadedFile);

router.get("/form-builder/response/:formId", getFormResponseByFormId);

router.delete(
  "/form-builder/response/:responseId",
  deleteFormResponseByResponseId
);

router
  .route("/form-builder/form-field")
  .post(createFormFieldByFormId)
  .patch(updateFormFieldsByFormId);

router.post("/form-builder/form-field/copy", copyFormField);

router.post(
  "/form-builder/form-field/radios-checkboxes/sort",
  saveRadioAndCheckboxSorting
);

router
  .route("/form-builder/form-field/radios-checkboxes/")
  .post(addRadioOrCheckboxByFormIdAndFieldId)
  .patch(updateRadioAndCheckBoxTextByFormIdAndFieldId);

router.delete(
  "/form-builder/form-field/radios-checkboxes/:radioOrCheckboxOptionId",
  deleteRadioOrCheckboxOption
);

//todo
// router.post("/form-builder/register/career", registerAsCareerForm);

// router.post("/form-builder/unregister/career", registerAsCareerForm);

router.delete(
  "/form-builder/:formId/:fieldId",
  deleteFormFieldByFormIdAndFieldId
);

module.exports = router;
