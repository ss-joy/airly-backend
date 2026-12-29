const prisma = require("../lib/prisma");
const { toId } = require("../lib/parse");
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

/** Turns validated request data into the columns of a career. */
const toCareerData = (input) => ({
  jobTitle: input.title,
  experienceTime: input.experienceTime,
  experienceTimeType: input.selectedExperienceTimeType,
  jobDescription: input.desc,
  jobResponsibilities: input.jobResponsibilities,
  deadline: new Date(input.deadline),
  requiredSkills: input.requiredSkills,
  education: input.education,
});

const toSkillLinks = (skillIds) => skillIds.map((skillId) => ({ skillId }));

exports.createCareer = async (req, res) => {
  try {
    const input = addCareerSchema.parse(req.body);

    const career = await prisma.career.create({
      data: {
        ...toCareerData(input),
        skills: { create: toSkillLinks(input.skillIndexes) },
      },
    });

    return res.status(201).json({
      message: "Career created successfully",
      careerId: career.id,
    });
  } catch (error) {
    console.log(error);
    return res
      .status(500)
      .json({ message: "Internal server error.", error: error });
  }
};

exports.updateCarrerById = async (req, res) => {
  try {
    const input = updateCareerSchema.parse(req.body.data);

    await prisma.career.update({
      where: { id: input.jobId },
      data: {
        ...toCareerData(input),
        // Replace all skills
        skills: { deleteMany: {}, create: toSkillLinks(input.skillIndexes) },
      },
    });

    return res.status(200).json({
      message: "Career updated successfully",
    });
  } catch (error) {
    console.log(error);
    return res
      .status(500)
      .json({ message: "Internal server error.", error: error });
  }
};

/** Careers with at least one skill, filtered by deadline. */
async function findCareers(deadline) {
  const careers = await prisma.career.findMany({
    where: { deadline, skills: { some: {} } },
    include: {
      skills: { include: { skill: true }, orderBy: { id: "asc" } },
    },
    orderBy: { id: "asc" },
  });

  return careers.map((career) => ({
    jobId: career.id,
    jobTitle: career.jobTitle,
    jobExperienceTime: career.experienceTime,
    jobExperienceTimeType: career.experienceTimeType,
    jobResponsibilities: career.jobResponsibilities,
    jobDescription: career.jobDescription,
    requiredSkills: career.requiredSkills,
    createdAt: career.createdAt,
    deadline: career.deadline,
    education: career.education,
    skills: career.skills.map(({ skill }) => skill.name),
  }));
}

exports.getAllCareer = async (req, res) => {
  try {
    return res.status(200).json(await findCareers({ gt: new Date() }));
  } catch (error) {
    return res
      .status(500)
      .json({ message: "Internal server error.", error: error });
  }
};

exports.getAllCareerForAdmin = async (req, res) => {
  try {
    const now = new Date();
    const [notExpiredCareerList, expiredCareerList] = await Promise.all([
      findCareers({ gt: now }),
      findCareers({ lt: now }),
    ]);

    return res.status(200).json({ expiredCareerList, notExpiredCareerList });
  } catch (error) {
    return res
      .status(500)
      .json({ message: "Internal server error.", error: error });
  }
};

const toSkillResponse = (skill) => ({ id: skill.id, skill_name: skill.name });

exports.getAllSkill = async (req, res) => {
  try {
    const skills = await prisma.skill.findMany({ orderBy: { id: "asc" } });
    return res.status(200).json(skills.map(toSkillResponse));
  } catch (error) {
    console.log(error);
    return res
      .status(500)
      .json({ message: error.message && "Internal server error." });
  }
};

exports.deleteCareerById = async (req, res) => {
  try {
    await prisma.career.deleteMany({ where: { id: toId(req.params.id) } });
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

    const skill = await prisma.skill.create({
      data: { name: req.body.newSkill },
    });

    return res.status(201).json({
      message: "Skill added successfully",
      skill: toSkillResponse(skill),
    });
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

    await prisma.uploadedCv.create({
      data: { filePath: req.file.filename, jobId: toId(req.body.jobId) },
    });

    return res.status(201).json({
      message: "cv file stored successfully",
      originalCvFileName: req.file.originalname,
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
    const filePath = req.params.cvFilePath;

    const { count } = await prisma.uploadedCv.deleteMany({
      where: { filePath },
    });
    if (count === 0) {
      return res.status(404).json({ message: "Cv file not found" });
    }

    // delete from storage
    await unlink(
      path.join(__dirname, "..", "uploads", "job-applications", filePath)
    );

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
    const cvFile =
      cvFilePath && typeof cvFilePath === "string"
        ? await prisma.uploadedCv.findFirst({ where: { filePath: cvFilePath } })
        : null;

    if (!cvLink && !cvFile) {
      return res.status(400).json({
        message: "Both Cv Link and Cv File are missing",
      });
    }

    let filePath = null;
    let attachment = null;
    try {
      if (cvFile) {
        filePath = path.join(
          __dirname,
          "..",
          "uploads",
          "job-applications",
          cvFile.filePath
        );
        attachment = await readFile(filePath, {
          encoding: "base64",
        });
      }
    } catch (error) {
      throw new Error("Cv file not found in system");
    }

    await prisma.jobPostResponse.create({
      data: {
        responderName: name,
        country,
        email,
        phone: phone || null,
        cvLink: cvLink || null,
        cvFilePath: cvFile?.filePath ?? null,
        portfolioLink,
        additionalDetails: additionalDetails || null,
        jobId: toId(selectedJobId),
      },
    });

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
    // if (cvFile) {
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
//   try {
//     const { cvFileId, cvLink } = req.body;
//     const formFields = Object.entries(req.body);

//     const cvFile = await prisma.uploadedCv.findUnique({
//       where: { id: toId(cvFileId) },
//     });

//     if (!cvLink && !cvFile) {
//       return res.status(400).json({
//         message: "Both Cv Link and Cv File are missing",
//       });
//     }

//     let filePath = null;
//     let attachment = null;
//     try {
//       if (cvFile && !cvLink) {
//         filePath = path.join(
//           __dirname,
//           "..",
//           "uploads",
//           "job-applications",
//           cvFile.filePath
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

//     const responseId = v4();
//     await prisma.careerFormResponse.createMany({
//       data: formFields.map(([fieldName, fieldResponse]) => ({
//         fieldName,
//         fieldResponse: fieldResponse || null,
//         responseId,
//         formId: toId(req.body.formId),
//         jobId: toId(req.body.selectedJobId),
//       })),
//     });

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
//     if (!cvLink && cvFile) {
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

//     return res
//       .status(201)
//       .json({ message: "Job response successfully recorded" });
//   } catch (error) {
//     console.log(error);
//     return res
//       .status(500)
//       .json({ message: "Internal server error.", error: error });
//   }
// };

exports.getAllCareerFormResponse = async (req, res) => {
  try {
    const careers = await prisma.career.findMany({
      where: { responses: { some: {} } },
      include: { responses: { orderBy: { createdAt: "desc" } } },
      orderBy: { id: "asc" },
    });

    const data = careers.map((career) => ({
      jobId: career.id,
      jobTitle: career.jobTitle,
      jobExperienceTime: career.experienceTime,
      jobExperienceTimeType: career.experienceTimeType,
      jobDeadline: career.deadline,
      responses: career.responses.map((response) => ({
        responseId: response.id,
        responseTime: response.createdAt,
        responderName: response.responderName,
        country: response.country,
        email: response.email,
        phone: response.phone,
        portfolioLink: response.portfolioLink,
        cvLink: response.cvLink,
        cvFilePath: response.cvFilePath,
        additionalDetails: response.additionalDetails,
      })),
    }));

    return res.status(200).json({
      data,
      message: "All responses for job postings",
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      message: "Something went wrong",
    });
  }
};
