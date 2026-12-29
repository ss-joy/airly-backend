const { z } = require("zod");

exports.addCareerSchema = z.object({
  title: z.string(),
  desc: z.string(),
  requiredSkills: z.string(),
  experienceTime: z.string(),
  selectedExperienceTimeType: z.string(),
  jobResponsibilities: z.string(),
  deadline: z.string(),
  skillIndexes: z.array(z.number()),
  education: z.string(),
});

exports.updateCareerSchema = z.object({
  jobId: z.number(),
  title: z.string(),
  desc: z.string(),
  requiredSkills: z.string(),
  experienceTime: z.string(),
  selectedExperienceTimeType: z.string(),
  jobResponsibilities: z.string(),
  deadline: z.string(),
  skillIndexes: z.array(z.number()),
  education: z.string(),
});

exports.recordJobPostResponceSchema = z.object({
  name: z.string(),
  country: z.string(),
  email: z.string(),
  phone: z.string(),
  portfolioLink: z.string(),
  cvLink: z.string(),
  additionalDetails: z.string(),
  selectedJobId: z.number(),
});
