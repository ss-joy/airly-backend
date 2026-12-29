const db = require("../lib/db.js");
const { getConnection } = require("../lib/db-with-promise");
const {
  addCareerSchema,
  updateCareerSchema,
  recordJobPostResponceSchema,
} = require("../schemas/careers.schema.js");
const { unlink, readFile } = require("fs/promises");
const sgMail = require("@sendgrid/mail");
const path = require("path");
const { emaiTemplatelHtml } = require("../lib/email-template.js");
const { v4 } = require("uuid");

const mailSendFrom = process.env.SENDGRID_EMAIL_FROM;
const mailAPIKey = process.env.SENDGRID_API_KEY;

sgMail.setApiKey(mailAPIKey);

exports.createCareer = async (req, res) => {
  const db = await getConnection();
  try {
    const {
      desc,
      title,
      jobResponsibilities,
      skillIndexes,
      experienceTime,
      selectedExperienceTimeType,
      requiredSkills,
      deadline,
      education,
    } = addCareerSchema.parse(req.body);

    await db.beginTransaction();

    const createCareerQuery = `
      INSERT INTO
          careers (
              job_title,
              experience_time,
              experience_time_type,
              job_description,
              job_responsibilities,
              deadline,
              required_skills,
              education
          )
      VALUES ( ? , ? , ? , ? , ? , ? , ? , ? );
    `;

    const [createJobResult] = await db.query(createCareerQuery, [
      title,
      experienceTime,
      selectedExperienceTimeType,
      desc,
      jobResponsibilities,
      deadline,
      requiredSkills,
      education,
    ]);

    const createdCareerId = createJobResult.insertId;

    const addSkillsToJobQuery = `
        INSERT INTO
            career_skills (career_id, skill_id)
        VALUES ( ? , ? );
    `;

    for (const skillId of skillIndexes) {
      await db.query(addSkillsToJobQuery, [createdCareerId, skillId]);
    }

    await db.commit();

    await db.end();

    return res.status(201).json({
      message: "Career created successfully",
      careerId: createdCareerId,
    });
  } catch (error) {
    console.log(error);
    await db.rollback();
    await db.end();

    return res
      .status(500)
      .json({ message: "Internal server error.", error: error });
  }
};

exports.updateCarrerById = async (req, res) => {
  const db = await getConnection();
  try {
    const {
      deadline,
      desc,
      experienceTime,
      jobId,
      jobResponsibilities,
      requiredSkills,
      selectedExperienceTimeType,
      title,
      skillIndexes,
      education,
    } = updateCareerSchema.parse(req.body.data);

    const updateCareerByIdQuery = `
      UPDATE careers
      SET
          experience_time = ?,
          experience_time_type = ?,
          required_skills = ?,
          job_description = ?,
          job_responsibilities = ?,
          deadline = ?,
          job_title = ?,
          education = ?
      WHERE
          id = ?;
    `;
    await db.beginTransaction();
    await db.query(updateCareerByIdQuery, [
      experienceTime,
      selectedExperienceTimeType,
      requiredSkills,
      desc,
      jobResponsibilities,
      deadline,
      title,
      education,
      jobId,
    ]);

    const deleteOldSkillsFromTable = `
        DELETE FROM career_skills
        WHERE
            career_id = ? ;
    `;
    await db.query(deleteOldSkillsFromTable, [jobId]);

    const updateSkillsQuery = `
    INSERT INTO
        career_skills (career_id, skill_id)
    VALUES ( ? , ? );
    `;
    for (const skillId of skillIndexes) {
      await db.query(updateSkillsQuery, [jobId, skillId]);
    }

    await db.commit();
    await db.end();

    return res.status(200).json({
      message: "Career updated successfully",
    });
  } catch (error) {
    console.log(error);
    await db.rollback();
    await db.end();
    return res
      .status(500)
      .json({ message: "Internal server error.", error: error });
  }
};

exports.getAllCareer = async (req, res) => {
  try {
    const getAllCareerQuery = `
        SELECT
            careers.id AS jobId,
            job_title AS jobTitle,
            experience_time AS jobExperienceTime,
            experience_time_type AS jobExperienceTimeType,
            job_responsibilities AS jobResponsibilities,
            job_description AS jobDescription,
            required_skills AS requiredSkills,
            created_at AS createdAt,
            deadline,
            education,
            JSON_ARRAYAGG(skill_name) AS skills
        FROM
            careers
            JOIN career_skills ON careers.id = career_skills.career_id
            JOIN skills ON skills.id = career_skills.skill_id
        WHERE 
            deadline >  NOW()
        GROUP BY
            careers.id;
    `;

    const [result] = await db.promise().query(getAllCareerQuery);
    return res.status(200).json(result);
  } catch (error) {
    return res
      .status(500)
      .json({ message: "Internal server error.", error: error });
  }
};

exports.getAllCareerForAdmin = async (req, res) => {
  try {
    const getAllNotExpiredCareerQuery = `
        SELECT
            careers.id AS jobId,
            job_title AS jobTitle,
            experience_time AS jobExperienceTime,
            experience_time_type AS jobExperienceTimeType,
            job_responsibilities AS jobResponsibilities,
            job_description AS jobDescription,
            required_skills AS requiredSkills,
            created_at AS createdAt,
            deadline,
            education,
            JSON_ARRAYAGG(skill_name) AS skills
        FROM
            careers
            JOIN career_skills ON careers.id = career_skills.career_id
            JOIN skills ON skills.id = career_skills.skill_id
        WHERE 
            deadline >  NOW()
        GROUP BY
            careers.id;
    `;

    const getAllExpiredCarrerQuery = `
        SELECT
            careers.id AS jobId,
            job_title AS jobTitle,
            experience_time AS jobExperienceTime,
            experience_time_type AS jobExperienceTimeType,
            job_responsibilities AS jobResponsibilities,
            job_description AS jobDescription,
            required_skills AS requiredSkills,
            created_at AS createdAt,
            deadline,
            JSON_ARRAYAGG(skill_name) AS skills
        FROM
            careers
            JOIN career_skills ON careers.id = career_skills.career_id
            JOIN skills ON skills.id = career_skills.skill_id
        WHERE 
            deadline <  NOW()
        GROUP BY
            careers.id;
    `;

    const [notExpiredCareerList] = await db
      .promise()
      .query(getAllNotExpiredCareerQuery);

    const [expiredCareerList] = await db
      .promise()
      .query(getAllExpiredCarrerQuery);

    return res.status(200).json({ expiredCareerList, notExpiredCareerList });
  } catch (error) {
    return res
      .status(500)
      .json({ message: "Internal server error.", error: error });
  }
};

exports.getAllSkill = async (req, res) => {
  try {
    const getSkillsQuery = `
    SELECT * FROM skills;
    `;

    const [result] = await db.promise().query(getSkillsQuery);
    return res.status(200).json(result);
  } catch (error) {
    console.log(error);
    return res
      .status(500)
      .json({ message: error.message && "Internal server error." });
  }
};

exports.deleteCareerById = async (req, res) => {
  try {
    if (!req.params.id)
      return res.status(401).json({
        message: "No career id found",
      });

    const deleteCarrerByIdQuery = `
        DELETE FROM careers WHERE id = ? ;
    `;

    await db.promise().query(deleteCarrerByIdQuery, [req.params.id]);
    return res.status(200).json({
      message: "Career deleted successfully",
    });
  } catch (error) {
    console.log(error);
    return res
      .status(500)
      .json({ message: error.message && "Internal server error." });
  }
};

exports.addNewSkill = async (req, res) => {
  try {
    if (!req?.body?.newSkill) return res.sendStatus(401);
    const addSkillQuery = `
      INSERT INTO skills (skill_name) VALUES (?);
    `;

    const [result] = await db
      .promise()
      .query(addSkillQuery, [req.body.newSkill]);

    return res
      .status(201)
      .json({ message: "Skill added successfully", skill: result });
  } catch (error) {
    console.log(error);
    return res
      .status(500)
      .json({ message: "Internal server error.", error: error });
  }
};

exports.saveApplicantCvFile = async (req, res) => {
  try {
    if (!req.file)
      return res.status(400).json({
        message: "No cv file was found",
      });

    const { file } = req;

    const saveCvFileData = `
        INSERT INTO
            uploaded_cvs (file_path,  job_id)
        VALUES ( ? , ? );
    `;
    await db
      .promise()
      .query(saveCvFileData, [req.file.filename, req.body.jobId]);

    return res.status(201).json({
      message: "cv file stored successfully",
      originalCvFileName: file.originalname,
      cvFilePath: req.file.filename,
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      message: "something went wrong",
    });
  }
};

exports.deleteCvById = async (req, res) => {
  try {
    if (!req.params?.cvFilePath)
      return res.status(400).json({ message: "No Cv file path found" });

    // delete record from db
    const getCvFileName = `
      SELECT file_path FROM uploaded_cvs WHERE file_path = ?
    `;

    const [cvNameResult] = await db
      .promise()
      .query(getCvFileName, [req.params.cvFilePath]);

    const deleteCvByCvIdQuery = `
      DELETE FROM uploaded_cvs WHERE file_path = ?;
    `;

    await db.promise().query(deleteCvByCvIdQuery, [req.params.cvFilePath]);

    const filePath = path.join(
      __dirname,
      "..",
      "uploads",
      "job-applications",
      cvNameResult[0].file_path
    );

    // delete from storage
    await unlink(filePath);

    return res.status(200).json({
      message: "Cv deleted successfully",
    });
  } catch (error) {
    console.log(error);
    if (error.code === "ENOENT")
      return res.status(200).json({
        message: "File does not exist on the server. It is already deleted",
      });
    return res.status(500).json({
      message: "something went wrong",
    });
  }
};

exports.recordJobResponse = async (req, res) => {
  try {
    console.log(req.body);
    // TODO:implement schema validation with zod later

    const {
      selectedJobId,
      additionalDetails,
      country,
      cvFilePath,
      cvLink,
      email,
      name,
      phone,
      portfolioLink,
    } = req.body;

    // handle portfolio cases
    if (!portfolioLink) {
      return res.status(400).json({
        message: "Pportfolio link is missing",
      });
    }

    // handle cv cases
    const findCvFileQuery = `
      SELECT * FROM uploaded_cvs WHERE file_path = ? ;
    `;

    const [cvFileFound] = await db
      .promise()
      .query(findCvFileQuery, [cvFilePath]);

    if (!cvLink && !cvFileFound[0]) {
      return res.status(400).json({
        message: "Both Cv Link and Cv File are missing",
      });
    }

    let filePath = null;
    let attachment = null;
    try {
      if (cvFileFound[0]) {
        filePath = path.join(
          __dirname,
          "..",
          "uploads",
          "job-applications",
          cvFileFound[0].file_path
        );
        attachment = await readFile(filePath, {
          encoding: "base64",
        });
      }
    } catch (error) {
      throw new Error("Cv file not found in system");
    }

    const recordJobPostResponseQuery = `
        INSERT INTO
            job_post_responses (
                responder_name,
                country,
                email,
                phone,
                cv_link,
                cv_file_path,
                portfolio_link,
                additional_details,
                job_id
            )
        VALUES (?, ?, ?, ?, ?, ?, ?, ? , ? );
    `;

    await db
      .promise()
      .query(recordJobPostResponseQuery, [
        name,
        country,
        email,
        phone === "" ? null : phone,
        cvLink === "" ? null : cvLink,
        cvFileFound[0]?.file_path === "" ? null : cvFileFound[0]?.file_path,
        portfolioLink === "" ? null : portfolioLink,
        additionalDetails === "" ? null : additionalDetails,
        selectedJobId,
      ]);

    // const msg = {
    //   // to: "career@airlystudio.com",
    //   // Use a real email address here for this to work
    //   to: "your-email@example.com",

    //   from: mailSendFrom,
    //   subject: "Application for recruitment at airly studio",
    //   html: `
    //       <div
    //         style="
    //           font-family: Helvetica, Arial, sans-serif;
    //           min-width: 1000px;
    //           overflow: auto;
    //           line-height: 2;
    //         "
    //       >
    //         <div style="margin: 50px auto; width: 70%; padding: 20px 0">
    //           <div style="border-bottom: 1px solid #eee">
    //             <a
    //               href=""
    //               style="
    //                 font-size: 1.4em;
    //                 color: #3052b5;
    //                 text-decoration: none;
    //                 font-weight: 600;
    //               "
    //               >Airly Studio Recruitment Response</a
    //             >
    //           </div>
    //           <p style="font-size: 1.1em">Name: ${name}</p>
    //           <p style="font-size: 1.1em">Country: ${country}</p>
    //           <p style="font-size: 1.1em">Email: ${email}</p>
    //          ${
    //            phone
    //              ? `<p style="font-size: 1.1em">Phone: ${
    //                  phone ? phone : ""
    //                }</p>`
    //              : ""
    //          }
    //           ${
    //             portfolioLink
    //               ? `<p style="font-size: 1.1em">Portfolio Link:
    //                    <a href="${portfolioLink}">${
    //                   portfolioLink ? portfolioLink : ""
    //                 }</a>
    //                  </p>`
    //               : ""
    //           }

    //           ${
    //             cvLink
    //               ? `<p style="font-size: 1.1em">
    //                 Cv Link:
    //                  <a href="${cvLink}">${cvLink ? cvLink : ""}</a>

    //               </p>`
    //               : ""
    //           }

    //           ${
    //             additionalDetails
    //               ? `<p style="font-size: 1.1em">
    //                 Additional Details: $
    //                 {additionalDetails ? additionalDetails : ""}
    //               </p>`
    //               : ""
    //           }

    //           <hr style="border: none; border-top: 1px solid #eee" />
    //           <div
    //             style="
    //               float: right;
    //               padding: 8px 0;
    //               color: #aaa;
    //               font-size: 0.8em;
    //               line-height: 1;
    //               font-weight: 300;
    //             "
    //           >
    //             <p>Airly Studio</p>
    //           </div>
    //         </div>
    //       </div>
    //   `,
    // };
    // if (cvFileFound[0]) {
    //   msg.attachments = [
    //     {
    //       content: attachment,
    //       filename: "attachment.pdf",
    //       type: "application/pdf",
    //       disposition: "attachment",
    //     },
    //   ];
    // }
    // sgMail
    //   .send(msg)
    //   .then(() => {})
    //   .catch((error) => {
    //     console.error(error);
    //   });
    return res
      .status(201)
      .json({ message: "Job response successfully recorded" });
  } catch (error) {
    console.log(error);
    return res
      .status(500)
      .json({ message: "Internal server error.", error: error });
  }
};

/**
 * This was desgned after airly forms was built.
 * one of the forms from airly-forms would be chosen
 * as the career form.
 * and that form would be used for job posting.
 *
 *
 * keeping for future reference
 */
// exports.recordJobResponse = async (req, res) => {
//   const db = await getConnection();

//   try {
//     await db.beginTransaction();
//     const { cvFileId, cvLink } = req.body;
//     const formFields = Object.entries(req.body);

//     const findCvFileQuery = `
//         SELECT * FROM uploaded_cvs WHERE id = ? ;
//     `;

//     const [cvFileFound] = await db.query(findCvFileQuery, [cvFileId]);

//     if (!cvLink && !cvFileFound[0]) {
//       return res.status(400).json({
//         message: "Both Cv Link and Cv File are missing",
//       });
//     }

//     let filePath = null;
//     let attachment = null;
//     try {
//       if (cvFileFound[0] && !cvLink) {
//         filePath = path.join(
//           __dirname,
//           "..",
//           "uploads",
//           "job-applications",
//           cvFileFound[0].file_path
//         );
//         attachment = await readFile(filePath, {
//           encoding: "base64",
//         });
//       }
//     } catch (error) {
//       return res.status(400).json({
//         message: "Cv File are missing",
//       });
//     }

//     const recordCareerFormResponseQuery = `
//     INSERT INTO
//         career_form_responses (
//             field_name,
//             field_response,
//             response_id,
//             created_at,
//             form_id,
//             job_id
//         )
//     VALUES (? , ? , ? , ? , ? , ?);
// `;
//     const responseId = v4();
//     const createdAt = new Date();
//     for (let [fieldName, fieldResponse] of formFields) {
//       await db.query(recordCareerFormResponseQuery, [
//         fieldName,
//         fieldResponse === "" || !fieldResponse ? null : fieldResponse,
//         responseId,
//         createdAt,
//         req.body.formId,
//         req.body.selectedJobId,
//       ]);
//     }

//     const msg = {
//       to: "career@airlystudio.com",
//       // Use a real email address here for this to work
//       // to: "your-email@example.com",

//       from: mailSendFrom,
//       subject: "Application for recruitment at airly studio",
//       html: emaiTemplatelHtml(
//         req.body?.name,
//         req.body?.country,
//         req.body?.email,
//         req.body?.phone,
//         req.body?.portfolioLink,
//         req.body?.githubLink,
//         req.body?.cvLink,
//         req.body?.additionalDetails
//       ),
//     };
//     if (!cvLink && cvFileFound[0]) {
//       msg.attachments = [
//         {
//           content: attachment,
//           filename: "attachment.pdf",
//           type: "application/pdf",
//           disposition: "attachment",
//         },
//       ];
//     }
//     await sgMail.send(msg);

//     await db.commit();
//     await db.end();
//     return res
//       .status(201)
//       .json({ message: "Job response successfully recorded" });
//   } catch (error) {
//     await db.rollback();
//     await db.end();

//     console.log(error);
//     return res
//       .status(500)
//       .json({ message: "Internal server error.", error: error });
//   }
// };

exports.getAllCareerFormResponse = async (req, res) => {
  const db = await getConnection();

  try {
    const getAllCareerFormResponse = `
        SELECT
            job_post_responses.id AS responseId,
            job_post_responses.created_at AS responseTime,
            job_post_responses.responder_name AS responderName,
            job_post_responses.country,
            job_post_responses.email,
            job_post_responses.phone,
            job_post_responses.portfolio_link AS portfolioLink,
            job_post_responses.cv_link AS cvLink,
            job_post_responses.cv_file_path AS cvFilePath,
            job_post_responses.additional_details AS additionalDetails,
            job_post_responses.job_id AS jobId,
            careers.job_title AS jobTitle,
            careers.experience_time AS jobExperienceTime,
            careers.experience_time_type AS jobExperienceTimeType,
            careers.deadline AS jobDeadline
        FROM
            job_post_responses
            JOIN careers ON job_post_responses.job_id = careers.id
        ORDER BY
            careers.id, job_post_responses.created_at DESC;
`;

    const [result] = await db.query(getAllCareerFormResponse);

    const groupedByJobId = result.reduce((acc, current) => {
      const existingGroup = acc.find((group) => group.jobId === current.jobId);
      if (existingGroup) {
        existingGroup.responses.push({
          responseId: current.responseId,
          responseTime: current.responseTime,
          responderName: current.responderName,
          country: current.country,
          email: current.email,
          phone: current.phone,
          portfolioLink: current.portfolioLink,
          cvLink: current.cvLink,
          cvFilePath: current.cvFilePath,
          additionalDetails: current.additionalDetails,
        });
      } else {
        acc.push({
          jobId: current.jobId,
          jobTitle: current.jobTitle,
          jobExperienceTime: current.jobExperienceTime,
          jobExperienceTimeType: current.jobExperienceTimeType,
          jobDeadline: current.jobDeadline,
          responses: [
            {
              responseId: current.responseId,
              responseTime: current.responseTime,
              responderName: current.responderName,
              country: current.country,
              email: current.email,
              phone: current.phone,
              portfolioLink: current.portfolioLink,
              cvLink: current.cvLink,
              cvFilePath: current.cvFilePath,
              additionalDetails: current.additionalDetails,
            },
          ],
        });
      }

      return acc;
    }, []);

    await db.end();
    return res.status(200).json({
      data: groupedByJobId,
      message: "All responses for job postings",
    });
  } catch (error) {
    console.log(error);
    await db.end();

    return res.status(500).json({
      message: "Something went wrong",
    });
  }
};
