const path = require("path");
const { unlink } = require("fs/promises");
const { v4 } = require("uuid");
const prisma = require("../lib/prisma");
const { AppError } = require("../lib/app-error");
const { toId } = require("../lib/parse");

const FORM_UPLOADS_DIR = path.join(
  __dirname,
  "..",
  "uploads",
  "airly-form-file-uploads"
);

/** Loads the fields of a form, and the options of each field, in display order. */
const includeFields = {
  fields: {
    include: { options: { orderBy: { sortOrder: "asc" } } },
    orderBy: { sortOrder: "asc" },
  },
};

const toFormResponse = (form) => ({
  formTitle: form.title,
  formId: form.id,
  formFields: form.fields.map((field) => {
    const options = field.options.map((option) => ({
      id: option.id,
      optionName: option.name,
    }));
    return {
      fieldId: field.id,
      fieldType: field.type,
      fieldName: field.name,
      required: field.isRequired,
      optionalText: field.optionalText,
      sortOrder: field.sortOrder,
      placeholder: field.placeholder,
      radioOptionsList: field.type === "radio" ? options : [],
      checkboxOptionsList: field.type === "checkbox" ? options : [],
    };
  }),
});

exports.createForm = async (req, res) => {
  try {
    const form = await prisma.form.create({
      data: {
        title: req.body.data ?? null,
        // Every new form starts with one empty field
        fields: { create: { name: "", type: "None", sortOrder: 0 } },
      },
    });

    return res.status(201).json({
      message: "Form created Successfully",
      formId: form.id,
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      message: "Something went wrong",
    });
  }
};

exports.getAllForm = async (_req, res) => {
  try {
    const forms = await prisma.form.findMany({
      include: includeFields,
      orderBy: { id: "asc" },
    });

    if (forms.length === 0) {
      return res.status(200).json({ message: "No form is created yet" });
    }
    return res.status(200).json(forms.map(toFormResponse));
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      message: "Something went wrong",
    });
  }
};

exports.getFormById = async (req, res) => {
  try {
    const { formId } = req.params;
    const form = await prisma.form.findUnique({
      where: { id: toId(formId) },
      include: includeFields,
    });

    if (!form)
      return res.status(404).json({
        message: `The form with formId ${formId} does not exists.`,
      });

    return res.status(200).json(toFormResponse(form));
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      message: "Something went wrong",
    });
  }
};

exports.deleteFormByFormId = async (req, res) => {
  try {
    // Fields, options, responses and uploads are deleted with it
    await prisma.form.deleteMany({ where: { id: toId(req.params.formId) } });

    return res.status(200).json({
      messsage: "Form deleted successfully",
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      message: "Something went wrong",
    });
  }
};

exports.deleteFormFieldByFormIdAndFieldId = async (req, res) => {
  try {
    await prisma.formField.deleteMany({
      where: { id: toId(req.params.fieldId), formId: toId(req.params.formId) },
    });

    return res.status(200).json({
      message: "Successfully deleted the form field",
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      message: "Something went wrong",
    });
  }
};

exports.createFormFieldByFormId = async (req, res, next) => {
  try {
    if (!req.body.formId) {
      throw new AppError("No form id is found", 400);
    }

    await prisma.formField.create({
      data: {
        name: "",
        type: "None",
        sortOrder: req.body.sortOrder ?? 0,
        optionalText: "",
        formId: toId(req.body.formId),
      },
    });

    return res.status(201).json({
      message: "Successfully created the form field",
    });
  } catch (error) {
    next(error);
  }
};

exports.updateFormFieldsByFormId = async (req, res, next) => {
  const { update_type: updateType } = req.query;

  try {
    if (!updateType)
      return res
        .status(400)
        .json({ message: "Must include the update_type query parameter!" });

    const formId = toId(req.body.formId);

    if (updateType === "full") {
      const { formFields, formTitle } = req.body;

      await prisma.$transaction([
        prisma.form.updateMany({
          where: { id: formId },
          data: { title: formTitle ?? null },
        }),
        ...formFields.map((field, index) =>
          prisma.formField.updateMany({
            where: { id: toId(field.fieldId), formId },
            data: {
              name: field.fieldName,
              isRequired: Boolean(field.required),
              optionalText: field.optionalText ?? null,
              placeholder: field.placeholder ?? null,
              sortOrder: index,
            },
          })
        ),
      ]);
    } else if (updateType === "only-type") {
      const { fieldId, selectedType } = req.body;

      if (!formId || !fieldId || !selectedType) {
        throw new AppError("Bad request", 400);
      }

      await prisma.formField.updateMany({
        where: { id: toId(fieldId), formId },
        data: { type: selectedType },
      });
    }

    return res.status(200).json({
      message: "Successfully updated all the form fields",
    });
  } catch (error) {
    next(error);
  }
};

exports.copyFormField = async (req, res, next) => {
  try {
    const { fieldData, sortOrder } = req.body;
    const formId = toId(req.body.formId);

    // Radio and checkbox fields are copied together with their options
    const options = ["radio", "checkbox"].includes(fieldData.fieldType)
      ? await prisma.formFieldOption.findMany({
          where: { formId, fieldId: toId(fieldData.fieldId) },
          orderBy: { sortOrder: "asc" },
        })
      : [];

    await prisma.formField.create({
      data: {
        name: fieldData.fieldName,
        type: fieldData.fieldType,
        optionalText: fieldData.optionalText ?? null,
        placeholder: fieldData.placeholder ?? null,
        isRequired: Boolean(fieldData.required),
        sortOrder: sortOrder ?? 0,
        formId,
        options: {
          create: options.map((option) => ({
            name: option.name,
            sortOrder: option.sortOrder,
            formId,
          })),
        },
      },
    });

    return res.status(201).json({
      message: "Input field copied successfully",
    });
  } catch (error) {
    next(error);
  }
};

// TODO: handle career forms later
exports.getCareerForm = async (req, res) => {
  try {
    const careerForm = await prisma.careerForm.findFirst({
      include: { form: { include: includeFields } },
      orderBy: { id: "asc" },
    });

    if (!careerForm) {
      return res.status(404).json({ message: "No Career form is created yet" });
    }
    return res.status(200).json(toFormResponse(careerForm.form));
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      message: "Something went wrong",
    });
  }
};

exports.saveUploadedFile = async (req, res, next) => {
  try {
    const { formId, fieldId } = req.body;
    if (!formId || !fieldId) {
      throw new AppError("FormId or FieldId is missing", 400);
    }

    const file = await prisma.formFileUpload.create({
      data: {
        savedFileName: req.file.filename,
        originalFileName: req.file.originalname,
        fieldId: toId(fieldId),
        formId: toId(formId),
      },
    });

    return res.status(201).json({
      originalFileName: file.originalFileName,
      savedFileName: file.savedFileName,
      fileId: file.id,
    });
  } catch (error) {
    next(error);
  }
};

exports.deleteUploadedFile = async (req, res, next) => {
  try {
    const { fileId } = req.query;
    if (!fileId) {
      throw new AppError("Some info is missing", 400);
    }

    const where = { id: toId(fileId) };
    const file = await prisma.formFileUpload.findUnique({ where });
    if (!file) throw new AppError("File no longer exists", 400);

    await prisma.formFileUpload.delete({ where });

    /**
     * Delete the file from the server
     */
    await unlink(path.join(FORM_UPLOADS_DIR, file.savedFileName));

    return res.status(200).json({
      message: "File deleted successfully",
    });
  } catch (error) {
    console.log(error);
    next(error);
  }
};

/** Answers are stored as text. Empty answers are stored as null. */
function toAnswerText(answer) {
  if (!answer) return null;
  return typeof answer === "string" ? answer : JSON.stringify(answer);
}

exports.recordFormResponse = async (req, res) => {
  try {
    const formId = toId(req.body.formId);
    const responseId = v4();
    const responseTime = new Date();

    await prisma.formResponse.createMany({
      data: req.body.formResponseData.map(({ fieldId, fieldResponse }) => ({
        fieldResponse: toAnswerText(fieldResponse),
        responseId,
        responseTime,
        formId,
        fieldId: toId(fieldId),
      })),
    });

    return res
      .status(201)
      .json({ message: "Form response successfully recorded" });
  } catch (error) {
    console.log(error);
    return res
      .status(500)
      .json({ message: "Internal server error.", error: error });
  }
};

exports.getFormResponseByFormId = async (req, res) => {
  try {
    const answers = await prisma.formResponse.findMany({
      where: { formId: toId(req.params.formId) },
      include: {
        field: { include: { options: { orderBy: { sortOrder: "asc" } } } },
      },
      orderBy: { id: "asc" },
    });

    // Answers with the same responseId belong to one submission
    const responses = new Map();
    for (const { responseId, responseTime, fieldResponse, field } of answers) {
      if (!responses.has(responseId)) {
        responses.set(responseId, { responseId, responseTime, responseItems: [] });
      }
      const optionNames = field.options.map((option) => option.name);
      responses.get(responseId).responseItems.push({
        fieldId: field.id,
        fieldName: field.name,
        fieldType: field.type,
        fieldResponse,
        radioOptions: field.type === "radio" ? optionNames : [],
        checkboxOptions: field.type === "checkbox" ? optionNames : [],
      });
    }

    return res.status(201).json([...responses.values()]);
  } catch (error) {
    console.log(error);
    return res
      .status(500)
      .json({ message: "Internal server error.", error: error });
  }
};

exports.deleteFormResponseByResponseId = async (req, res) => {
  try {
    await prisma.formResponse.deleteMany({
      where: { responseId: req.params.responseId },
    });

    return res.status(200).json({
      message: "Form Response deleted successfully",
    });
  } catch (error) {
    console.log(error);
    return res
      .status(500)
      .json({ message: "Internal server error.", error: error });
  }
};

//TODO: handle registering other forms as career forms
// exports.registerAsCareerForm = async (req, res) => {
//   try {
//     const formId = toId(req.body.formId);
//     if (!formId) return res.status(400).json({ message: "Form Id is missing" });

//     if (await prisma.careerForm.findFirst())
//       return res.status(409).json({ message: "A career form already exists" });

//     await prisma.careerForm.create({ data: { formId } });

//     return res.status(200).json({
//       message: "Career form registered successfully!!",
//     });
//   } catch (error) {
//     return res.status(500).json({
//       message: "Something went wrong!!",
//       error: error,
//     });
//   }
// };

/**
 * radio and checkboxes
 */

exports.addRadioOrCheckboxByFormIdAndFieldId = async (req, res, next) => {
  try {
    const { sortOrder, formId, fieldId, type } = req.body;
    if (
      sortOrder === undefined ||
      formId === undefined ||
      fieldId === undefined ||
      type === undefined
    ) {
      throw new AppError("Bad reqeust", 400);
    }

    await prisma.formFieldOption.create({
      data: {
        name: `${type} option ${sortOrder + 1}`,
        sortOrder,
        fieldId: toId(fieldId),
        formId: toId(formId),
      },
    });

    return res.status(201).json({
      message: "Radio option addess successfully!",
    });
  } catch (error) {
    next(error);
  }
};

exports.deleteRadioOrCheckboxOption = async (req, res) => {
  try {
    await prisma.formFieldOption.deleteMany({
      where: { id: toId(req.params.radioOrCheckboxOptionId) },
    });

    return res.status(200).json({
      message: "Radio option deleted successfully!",
    });
  } catch (error) {
    console.log(error);
    return res
      .status(500)
      .json({ message: "Internal server error.", error: error });
  }
};

exports.updateRadioAndCheckBoxTextByFormIdAndFieldId = async (req, res) => {
  try {
    const formId = toId(req.body.formId);

    await prisma.$transaction(
      req.body.data.flatMap((field) =>
        field.radioOrCheckboxList.map((option) =>
          prisma.formFieldOption.updateMany({
            where: {
              id: toId(option.id),
              fieldId: toId(field.fieldId),
              formId,
            },
            data: { name: option.optionName },
          })
        )
      )
    );

    return res.status(200).json({
      message: "Radio option updated successfully!",
    });
  } catch (error) {
    console.log(error);
    return res
      .status(500)
      .json({ message: "Internal server error.", error: error });
  }
};

exports.saveRadioAndCheckboxSorting = async (req, res) => {
  try {
    // data holds one ordered list of options per field
    await prisma.$transaction(
      req.body.data.flatMap((options) =>
        options.map((option, index) =>
          prisma.formFieldOption.updateMany({
            where: { id: toId(option.id) },
            data: { sortOrder: index },
          })
        )
      )
    );

    return res.status(200).json({
      message: "Raio List Sorting updated successfully",
    });
  } catch (error) {
    console.log(error);
    return res
      .status(500)
      .json({ message: "Internal server error.", error: error });
  }
};

/**
 * Serve stored files to the form builder
 */

exports.sendUploadedFormBuilderFile = async (req, res) => {
  try {
    const { fieldId, formId, savedFileName } = req.query;

    const file = await prisma.formFileUpload.findFirst({
      where: {
        fieldId: toId(fieldId),
        formId: toId(formId),
        savedFileName: String(savedFileName),
      },
    });

    if (!file) {
      return res.status(404).json({
        message: "The cv file could not be found on our system",
      });
    }

    return res.sendFile(path.join(FORM_UPLOADS_DIR, file.savedFileName));
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      message: "Something went wrong while getting your file",
    });
  }
};
