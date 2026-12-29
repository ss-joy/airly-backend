const path = require("path");
const { AppError } = require("../lib/app-error");
const { getConnection } = require("../lib/db-with-promise");
const { v4 } = require("uuid");
const { unlink } = require("fs/promises");

exports.createForm = async (req, res) => {
  const db = await getConnection();
  try {
    await db.beginTransaction();

    const body = req.body;
    const createFormQuery = `
        INSERT INTO forms (form_title) VALUES ( ? );
    `;
    const [result] = await db.query(createFormQuery, [body.data]);

    const storeFormFieldsQuery = `
        INSERT INTO
            form_fields (
                field_name,
                field_type,
                is_required,
                sort_order,
                form_id
            )
        VALUES (?, ?, ?, ? , ?);
    `;

    await db.query(storeFormFieldsQuery, ["", "None", 0, 0, result.insertId]);

    await db.commit();
    await db.end();

    return res.status(201).json({
      message: "Form created Successfully",
      formId: result.insertId,
    });
  } catch (error) {
    console.log(error);

    await db.rollback();
    await db.end();

    return res.status(500).json({
      message: "Something went wrong",
    });
  }
};

exports.getAllForm = async (_req, res) => {
  const db = await getConnection();
  try {
    const getAllFormIdsQuery = `
    SELECT * 
    FROM forms;
    `;
    const [formsResult] = await db.query(getAllFormIdsQuery);

    const getAllFormFieldsByIdQuery = `
        SELECT
            id AS fieldId,
            field_type AS fieldType,
            field_name AS fieldName,
            is_required AS required,
            optional_text AS optionalText,
            sort_order AS sortOrder,
            placeholder
        FROM form_fields
        WHERE
            form_id = ?
        ORDER BY sort_order ;
    `;
    if (formsResult.length === 0) {
      return res.status(200).json({ message: "No form is created yet" });
    }

    /**
     * GET ALL THE FORMS
     */

    const forms = [];
    for (const form of formsResult) {
      const [formFieldsResult] = await db.query(getAllFormFieldsByIdQuery, [
        form.id,
      ]);
      forms.push({
        formTitle: form.form_title,
        formId: form.id,
        formFields: formFieldsResult.map((item) => ({
          ...item,
          required: item.required === 0 ? false : true,
          radioOptionsList: [],
          checkboxOptionsList: [],
        })),
      });
    }

    /**
     * FIND radio options
     */

    const findRadioOrCheckBoxOptionsQuery = `
        SELECT
          id,
          option_name AS optionName
        FROM radio_and_checkbox
        WHERE form_id = ? AND field_id = ? 
        ORDER BY sort_order;
    `;

    for (const form of forms) {
      for (const formField of form.formFields) {
        if (formField.fieldType === "radio") {
          const [qResult] = await db.query(findRadioOrCheckBoxOptionsQuery, [
            form.formId,
            formField.fieldId,
          ]);
          formField.radioOptionsList = [...qResult];
        }
      }
    }

    /**
     * Find checkboxe options
     */

    for (const form of forms) {
      for (const formField of form.formFields) {
        if (formField.fieldType === "checkbox") {
          const [qResult] = await db.query(findRadioOrCheckBoxOptionsQuery, [
            form.formId,
            formField.fieldId,
          ]);
          formField.checkboxOptionsList = [...qResult];
        }
      }
    }
    await db.end();

    return res.status(200).json(forms);
  } catch (error) {
    console.log(error);

    await db.end();

    return res.status(500).json({
      message: "Something went wrong",
    });
  }
};

exports.getFormById = async (req, res) => {
  const db = await getConnection();
  try {
    const formId = req.params.formId;
    if (!formId)
      return res.status(400).json({
        message: "Form id is missing",
      });

    const getFormIdQuery = `
        SELECT * 
        FROM forms
        WHERE
          id = ?;
    `;

    const [formIdResult] = await db.query(getFormIdQuery, [formId]);

    if (formIdResult.length === 0)
      return res.status(404).json({
        message: `The form with formId ${formId} does not exists.`,
      });

    const getFormFieldsQuery = `
      SELECT
          id AS fieldId,
          field_type AS fieldType,
          field_name AS fieldName,
          is_required AS required,
          optional_text AS optionalText,
          sort_order AS sortOrder,
          placeholder
      FROM form_fields
      WHERE
          form_id = ?
      ORDER BY sort_order ;
  `;

    const [formFieldsResult] = await db.query(getFormFieldsQuery, [formId]);
    /**
     * Get radio button options
     */
    const getRadioAndCheckboxOptionsListQuery = `
          SELECT
            id,
            option_name AS optionName
          FROM radio_and_checkbox
          WHERE form_id = ? AND field_id = ? 
          ORDER BY sort_order;
    `;
    for (const ite of formFieldsResult) {
      if (ite.fieldType === "radio") {
        const [res] = await db.query(getRadioAndCheckboxOptionsListQuery, [
          formId,
          ite.fieldId,
        ]);
        ite.radioOptionsList = res;
      } else {
        ite.radioOptionsList = [];
      }
    }

    for (const ite of formFieldsResult) {
      if (ite.fieldType === "checkbox") {
        const [res] = await db.query(getRadioAndCheckboxOptionsListQuery, [
          formId,
          ite.fieldId,
        ]);
        ite.checkboxOptionsList = res;
      } else {
        ite.checkboxOptionsList = [];
      }
    }

    const form = {
      formTitle: formIdResult[0].form_title,
      formId: formIdResult[0].id,
      formFields: formFieldsResult,
    };

    await db.end();
    return res.status(200).json(form);
  } catch (error) {
    console.log(error);

    await db.end();

    return res.status(500).json({
      message: "Something went wrong",
    });
  }
};

exports.deleteFormByFormId = async (req, res) => {
  const db = await getConnection();
  try {
    const deleteFormQuery = `
    DELETE 
    FROM forms
    WHERE
      id = ? 
    `;
    await db.query(deleteFormQuery, [req.params.formId]);

    await db.end();

    return res.status(200).json({
      messsage: "Form deleted successfully",
    });
  } catch (error) {
    console.log(error);

    await db.end();

    return res.status(500).json({
      message: "Something went wrong",
    });
  }
};

exports.deleteFormFieldByFormIdAndFieldId = async (req, res) => {
  const db = await getConnection();

  try {
    const { formId, fieldId } = req.params;
    const deleteFieldQuery = `
        DELETE FROM form_fields WHERE form_id = ? AND id = ? ;
    `;
    await db.query(deleteFieldQuery, [formId, fieldId]);

    return res.status(200).json({
      message: "Successfully deleted the form field",
    });
  } catch (error) {
    console.log(error);

    await db.end();

    return res.status(500).json({
      message: "Something went wrong",
    });
  }
};

exports.createFormFieldByFormId = async (req, res, next) => {
  const db = await getConnection();

  try {
    if (!req.body.formId) {
      throw new AppError("No form id is found", 400);
    }
    const createFormField = `
        INSERT INTO
            form_fields (
                field_name,
                field_type,
                is_required,
                sort_order,
                optional_text,
                form_id
            )
        VALUES (? , ? , ? , ? , ? ,?);
    `;

    await db.query(createFormField, [
      "",
      "None",
      0,
      req.body.sortOrder,
      "",
      req.body.formId,
    ]);
    await db.end();
    return res.status(201).json({
      message: "Successfully created the form field",
    });
  } catch (error) {
    await db.end();

    next(error);
  }
};

exports.updateFormFieldsByFormId = async (req, res, next) => {
  const db = await getConnection();
  const { update_type: updateType } = req.query;

  try {
    if (!updateType)
      return res
        .status(400)
        .json({ message: "Must include the update_type query parameter!" });

    if (updateType === "full") {
      const { formFields, formId, formTitle } = req.body;

      const updateFormTitleQuery = `
          UPDATE forms
          SET
            form_title = ?
          WHERE id = ?;
      `;
      await db.query(updateFormTitleQuery, [formTitle, formId]);

      const updateFormFieldQuery = `
          UPDATE form_fields
          SET 
              field_name = ? ,
              is_required = ? ,
              optional_text = ?,
              placeholder = ?,
              sort_order = ?
          WHERE id = ? AND form_id = ?;
      `;

      for (let item = 0; item < formFields.length; item++) {
        await db.query(updateFormFieldQuery, [
          formFields[item].fieldName,
          formFields[item].required ? 1 : 0,
          formFields[item].optionalText,
          formFields[item].placeholder,
          item,
          formFields[item].fieldId,
          formId,
        ]);
      }
    } else if (updateType === "only-type") {
      const { formId, fieldId, selectedType } = req.body;

      if (!formId || !fieldId || !selectedType) {
        throw new AppError("Bad request", 400);
      }

      const updateFormFieldType = `
          UPDATE form_fields
          SET 
              field_type = ? 
          WHERE id = ? AND form_id = ?;
      `;
      await db.query(updateFormFieldType, [selectedType, fieldId, formId]);
    }

    await db.end();

    return res.status(200).json({
      message: "Successfully updated all the form fields",
    });
  } catch (error) {
    await db.end();
    next(error);
  }
};

exports.copyFormField = async (req, res, next) => {
  const db = await getConnection();

  try {
    const { body } = req;
    const fieldType = body.fieldData.fieldType;

    const createFormField = `
          INSERT INTO
              form_fields (
                  field_name,
                  field_type,
                  optional_text,
                  placeholder,
                  is_required,
                  sort_order,
                  form_id
              )
          VALUES (? , ? , ? , ? , ?);
      `;

    if (fieldType === "checkbox") {
      // create the form field
      const [createdField] = await db.query(createFormField, [
        body.fieldData.fieldName,
        body.fieldData.fieldType,
        body.fieldData.optionalText,
        body.fieldData.placeholder,
        body.fieldData.required,
        body.sortOrder,
        body.formId,
      ]);

      // find the checkbox options of the field
      const findRadioOrCheckBoxOptionsQuery = `
            SELECT *
            FROM radio_and_checkbox
            WHERE form_id = ? AND field_id = ?
            ORDER BY sort_order;
        `;
      const [checkboxes] = await db.query(findRadioOrCheckBoxOptionsQuery, [
        body.formId,
        body.fieldData.fieldId,
      ]);

      //  add the checkboxes for the newly created field
      const copyCheckboxOptionQuery = `
          INSERT INTO
              radio_and_checkbox (
                  option_name,
                  sort_order,
                  field_id,
                  form_id
              )
          VALUES (? , ? , ? , ?);
      `;

      checkboxes.forEach(async (checkbox) => {
        await db.query(copyCheckboxOptionQuery, [
          checkbox.option_name,
          checkbox.sort_order,
          createdField.insertId,
          body.formId,
        ]);
      });
    } else if (fieldType === "radio") {
      // create the form field
      const [createdField] = await db.query(createFormField, [
        body.fieldData.fieldName,
        body.fieldData.fieldType,
        body.fieldData.optionalText,
        body.fieldData.placeholder,
        body.fieldData.required,
        body.sortOrder,
        body.formId,
      ]);

      // find the radio options of the field
      const findRadioOrCheckBoxOptionsQuery = `
            SELECT *
            FROM radio_and_checkbox
            WHERE form_id = ? AND field_id = ?
            ORDER BY sort_order;
        `;
      const [radios] = await db.query(findRadioOrCheckBoxOptionsQuery, [
        body.formId,
        body.fieldData.fieldId,
      ]);

      //  add the checkboxes for the newly created field
      const copyRadioOptionQuery = `
          INSERT INTO
              radio_and_checkbox (
                  option_name,
                  sort_order,
                  field_id,
                  form_id
              )
          VALUES (? , ? , ? , ?);
      `;

      radios.forEach(async (radio) => {
        await db.query(copyRadioOptionQuery, [
          radio.option_name,
          radio.sort_order,
          createdField.insertId,
          body.formId,
        ]);
      });
    } else {
      await db.query(createFormField, [
        body.fieldData.fieldName,
        body.fieldData.fieldType,
        body.fieldData.optionalText,
        body.fieldData.placeholder,
        body.fieldData.required,
        body.sortOrder,
        body.formId,
      ]);
    }

    await db.end();

    return res.status(201).json({
      message: "Input field copied successfully",
    });
  } catch (error) {
    await db.end();

    next(error);
  }
};
// TODO: handle career forms later
exports.getCareerForm = async (req, res) => {
  const db = await getConnection();
  try {
    const getCareerFormId = `
      SELECT form_id
      FROM career_form
    `;
    const [result] = await db.query(getCareerFormId);

    if (result.length === 0) {
      return res.status(404).json({ message: "No Career form is created yet" });
    }
    const careerFormId = result[0].form_id;

    const getCareerFormTitle = `
      SELECT form_title FROM forms WHERE id = ? ;
    `;
    const [result2] = await db.query(getCareerFormTitle, [careerFormId]);
    const careerFormTitle = result2[0]?.form_title;

    const getCareerFormFieldsQuery = `
        SELECT
            id AS fieldId,
            field_type AS fieldType,
            field_name AS fieldName,
            is_required AS required,
            optional_text AS optionalText,
            sort_order AS sortOrder
        FROM form_fields
        WHERE
            form_id = ?
        ORDER BY sort_order ;
    `;
    const [result3] = await db.query(getCareerFormFieldsQuery, [careerFormId]);
    const careerForm = {
      formTitle: careerFormTitle,
      formId: careerFormId,
      formFields: result3,
    };

    await db.end();

    return res.status(200).json(careerForm);
  } catch (error) {
    console.log(error);

    await db.end();

    return res.status(500).json({
      message: "Something went wrong",
    });
  }
};

exports.saveUploadedFile = async (req, res, next) => {
  const db = await getConnection();
  try {
    const { formId, fieldId } = req.body;
    if (!formId || !fieldId) {
      throw new AppError("FormId or FieldId is missing", 400);
    }
    const saveUploadedFilePathQuery = `
      INSERT INTO
          airly_forms_file_uploads ( 
            saved_file_name, 
            original_file_name, 
            field_id, 
            form_id
          )
      VALUES
          ( ? , ? , ? , ? );
    `;

    const [result] = await db.query(saveUploadedFilePathQuery, [
      req.file.filename,
      req.file.originalname,
      fieldId,
      formId,
    ]);
    return res.status(201).json({
      originalFileName: req.file.originalname,
      savedFileName: req.file.filename,
      fileId: result.insertId,
    });
  } catch (error) {
    await db.end();
    next(error);
  }
};

exports.deleteUploadedFile = async (req, res, next) => {
  const db = await getConnection();

  try {
    const { fileId } = req.query;
    if (!fileId) {
      throw new AppError("Some info is missing", 400);
    }
    const findFileNameQuery = `
      SELECT saved_file_name
        FROM airly_forms_file_uploads
      WHERE
        id = ? ;
    `;
    const [ans] = await db.query(findFileNameQuery, [+fileId]);

    if (ans.length === 0) throw new AppError("File no longer exists", 400);

    const deleteUploadedFIleQuery = `
      DELETE FROM airly_forms_file_uploads
      WHERE
        id = ? ;
    `;
    await db.query(deleteUploadedFIleQuery, [+fileId]);

    /**
     * Delete the file from the server
     */
    const filePath = path.join(
      __dirname,
      "..",
      "uploads",
      "airly-form-file-uploads",
      ans[0].saved_file_name
    );

    await unlink(filePath);

    return res.status(200).json({
      message: "File deleted successfully",
    });
  } catch (error) {
    console.log(error);
    await db.end();
    next(error);
  }
};

exports.recordFormResponse = async (req, res) => {
  const db = await getConnection();

  try {
    const formFields = req.body.formResponseData;
    await db.beginTransaction();

    const recordFormResponseQuery = `
    INSERT INTO
        form_responses (
            field_response,
            response_id,
            response_time,
            form_id,
            field_id
        )
    VALUES ( ? , ? , ? , ? , ?);
`;

    const responseId = v4();
    const createdAt = new Date();

    for (let it of formFields) {
      const { fieldResponse, fieldId } = it;
      await db.query(recordFormResponseQuery, [
        fieldResponse === "" || !fieldResponse ? null : fieldResponse,
        responseId,
        createdAt,
        req.body.formId,
        fieldId,
      ]);
    }

    await db.commit();
    await db.end();

    return res
      .status(201)
      .json({ message: "Form response successfully recorded" });
  } catch (error) {
    await db.rollback();
    await db.end();

    console.log(error);
    return res
      .status(500)
      .json({ message: "Internal server error.", error: error });
  }
};

exports.getFormResponseByFormId = async (req, res) => {
  const db = await getConnection();

  try {
    const getFormResponsesByFormIdQuery = `
        SELECT
            form_responses.response_id AS responseId,
            MAX( form_responses.response_time ) AS responseTime,
                JSON_ARRAYAGG(
                JSON_OBJECT(
                    'fieldType', form_fields.field_type,
                    'fieldResponse', form_responses.field_response,
                    'fieldId', form_fields.id
                )
            ) AS responseItems
        FROM
            form_responses
            JOIN form_fields ON form_responses.field_id = form_fields.id
        WHERE  form_responses.form_id = ?
        GROUP BY form_responses.response_id ;
`;

    const [responses] = await db.query(getFormResponsesByFormIdQuery, [
      req.params.formId,
    ]);

    // find the fieldNames for all the responses
    const findFieldNameQuery = `SELECT field_name FROM form_fields WHERE id = ?;`;

    const updatedResponses = await Promise.all(
      responses.map(async (singleResponse) => {
        const updatedItems = await Promise.all(
          singleResponse.responseItems.map(async (res) => {
            const [ans] = await db.query(findFieldNameQuery, [res.fieldId]);
            res.fieldName = ans[0].field_name;
            return res;
          })
        );

        return { ...singleResponse, responseItems: updatedItems };
      })
    );

    const findAllRadioOptionsForAFieldQuery = `
        SELECT
            option_name AS optionName
        FROM
            radio_and_checkbox
        WHERE
            field_id = ?;
    `;

    /**
     * Get the radio options for an input if it is of radio type
     */

    const updatedResponse2 = await Promise.all(
      updatedResponses.map(async (singleResponse) => {
        const updatedItems = await Promise.all(
          singleResponse.responseItems.map(async (res) => {
            if (res.fieldType === "radio") {
              const [radioOptions] = await db.query(
                findAllRadioOptionsForAFieldQuery,
                [res.fieldId]
              );
              res.radioOptions = radioOptions.map(
                (option) => option.optionName
              );
              res.checkboxOptions = [];
            } else if (res.fieldType === "checkbox") {
              const [checkboxOptions] = await db.query(
                findAllRadioOptionsForAFieldQuery,
                [res.fieldId]
              );
              res.checkboxOptions = checkboxOptions.map(
                (option) => option.optionName
              );
              res.radioOptions = [];
            } else {
              res.radioOptions = [];
              res.checkboxOptions = [];
            }
            return res;
          })
        );

        return { ...singleResponse, responseItems: updatedItems };
      })
    );
    await db.end();

    return res.status(201).json(updatedResponse2);
  } catch (error) {
    await db.end();

    console.log(error);
    return res
      .status(500)
      .json({ message: "Internal server error.", error: error });
  }
};

exports.deleteFormResponseByResponseId = async (req, res) => {
  const db = await getConnection();
  try {
    const deleteResponseQuery = `
        DELETE
        FROM form_responses
        WHERE
            response_id = ?
    `;

    await db.query(deleteResponseQuery, [req.params.responseId]);
    await db.end();

    return res.status(200).json({
      message: "Form Response deleted successfully",
    });
  } catch (error) {
    await db.end();

    console.log(error);
    return res
      .status(500)
      .json({ message: "Internal server error.", error: error });
  }
};
//TODO: handle registering other forms as career forms
// exports.registerAsCareerForm = async (req, res) => {
//   const db = await getConnection();
//   try {
//     const formId = req.body.formId;
//     if (!formId) return res.status(400).json({ message: "Form Id is missing" });

//     const findCareerFormQuery = `
//       SELECT *
//       FROM career_form;
//     `;
//     const [resp] = await db.query(findCareerFormQuery);

//     if (resp.length !== 0)
//       return res.status(409).json({ message: "A career form already exists" });

//     const registerAsCareerFormQuery = `
//         INSERT INTO
//             career_form (form_id, created_at)
//         VALUES (?, ?);
//     `;
//     const [resp2] = await db.query(registerAsCareerFormQuery, [
//       formId,
//       new Date(),
//     ]);
//     await db.end();
//     return res.status(200).json({
//       message: "Career form registered successfully!!",
//     });
//   } catch (error) {
//     await db.end();
//     return res.status(500).json({
//       message: "Something went wrong!!",
//       error: error,
//     });
//   }
// };

// //TODO
// exports.unregisterAsCareerForm = async (req, res) => {
//   const db = await getConnection();
//   try {
//     const formId = req.body.formId;
//     if (!formId) return res.status(400).json({ message: "Form Id is missing" });

//     const findCareerFormQuery = `
//       SELECT *
//       FROM career_form;
//     `;
//     const [resp] = await db.query(findCareerFormQuery);

//     if (resp.length !== 0)
//       return res.status(409).json({ message: "A career form already exists" });

//     const registerAsCareerFormQuery = `
//         INSERT INTO
//             career_form (form_id, created_at)
//         VALUES (?, ?);
//     `;
//     const [resp2] = await db.query(registerAsCareerFormQuery, [
//       formId,
//       new Date(),
//     ]);
//     await db.end();
//     return res.status(200).json({
//       message: "Career form registered successfully!!",
//     });
//   } catch (error) {
//     await db.end();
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
  const db = await getConnection();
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

    const insertRadioOptionQuery = `
        INSERT INTO
            radio_and_checkbox (
                option_name,
                sort_order,
                field_id,
                form_id
            )
        VALUES (? , ? , ? , ?);
    `;
    await db.query(insertRadioOptionQuery, [
      `${type} option ${sortOrder + 1}`,
      sortOrder,
      fieldId,
      formId,
    ]);

    await db.end();

    return res.status(201).json({
      message: "Radio option addess successfully!",
    });
  } catch (error) {
    await db.end();
    next(error);
  }
};

exports.deleteRadioOrCheckboxOption = async (req, res) => {
  const db = await getConnection();

  try {
    const optionId = req.params.radioOrCheckboxOptionId;

    const deleteRadioOrCheckboxOptionQuery = `
        DELETE FROM radio_and_checkbox WHERE id = ? ;
    `;
    await db.query(deleteRadioOrCheckboxOptionQuery, [parseInt(optionId)]);

    await db.end();

    return res.status(200).json({
      message: "Radio option deleted successfully!",
    });
  } catch (error) {
    await db.end();

    console.log(error);
    return res
      .status(500)
      .json({ message: "Internal server error.", error: error });
  }
};

exports.updateRadioAndCheckBoxTextByFormIdAndFieldId = async (req, res) => {
  const db = await getConnection();

  try {
    await db.beginTransaction();

    const updateOptionsListQuery = `
        UPDATE radio_and_checkbox
        SET
            option_name = ?
        WHERE
            id = ?
            AND field_id = ?
            AND form_id = ?;
    `;

    for (const field of req.body.data) {
      for (const listItem of field.radioOrCheckboxList) {
        await db.query(updateOptionsListQuery, [
          listItem.optionName,
          listItem.id,
          field.fieldId,
          req.body.formId,
        ]);
      }
    }

    await db.commit();
    await db.end();

    return res.status(200).json({
      message: "Radio option updated successfully!",
    });
  } catch (error) {
    await db.rollback();
    await db.end();

    console.log(error);
    return res
      .status(500)
      .json({ message: "Internal server error.", error: error });
  }
};

exports.saveRadioAndCheckboxSorting = async (req, res) => {
  const db = await getConnection();

  try {
    await db.beginTransaction();

    const updateRadioListSortingQuery = `
      UPDATE radio_and_checkbox
      SET
          sort_order = ?
      WHERE
          id = ?;   
    `;
    const { data } = req.body;
    for (const radioListGroup of data) {
      for ([index, radioItem] of radioListGroup.entries()) {
        //iterate over a single radio list group
        await db.query(updateRadioListSortingQuery, [index, radioItem.id]);
      }
    }

    await db.commit();
    await db.end();

    return res.status(200).json({
      message: "Raio List Sorting updated successfully",
    });
  } catch (error) {
    await db.rollback();
    await db.end();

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
  const db = await getConnection();
  try {
    const { fieldId, formId, savedFileName } = req.query;

    const getUploadedFileQuery = `
        SELECT * 
        FROM airly_forms_file_uploads
        WHERE field_id = ?
          AND form_id = ?
          AND saved_file_name = ? ;
  `;
    const [ans] = await db.query(getUploadedFileQuery, [
      fieldId,
      formId,
      savedFileName,
    ]);

    if (ans.length === 0) {
      return res.status(404).json({
        message: "The cv file could not be found on our system",
      });
    }
    const imagePath = path.join(
      __dirname,
      "../uploads/airly-form-file-uploads",
      ans[0].saved_file_name
    );

    return res.sendFile(imagePath);
  } catch (error) {
    await db.end();
    console.log(error);
    res.status(500).json({
      message: "Something went wrong while getting your file",
    });
  }
};
