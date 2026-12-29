-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'user',
    "registered" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_login" TIMESTAMPTZ(3),
    "reset_token" TEXT,
    "reset_token_expiration" TIMESTAMPTZ(3),

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "blog_post" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "desc" TEXT NOT NULL,
    "long_desc" TEXT NOT NULL,
    "coverImage" TEXT NOT NULL,
    "created_by" TEXT NOT NULL,
    "upload_time" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "views" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "blog_post_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "portfolio" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "desc" TEXT NOT NULL,
    "coverImage" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "sortedOrder" INTEGER NOT NULL DEFAULT 1000,

    CONSTRAINT "portfolio_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "portfolio_pictures" (
    "id" TEXT NOT NULL,
    "portfolio_image_id" TEXT NOT NULL,
    "image" TEXT NOT NULL,
    "sortedOrder" INTEGER NOT NULL DEFAULT 1000,

    CONSTRAINT "portfolio_pictures_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "portfolio_tags" (
    "id" TEXT NOT NULL,
    "portfolio_tag_id" TEXT NOT NULL,
    "tag" TEXT NOT NULL,

    CONSTRAINT "portfolio_tags_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "portfolio_visits" (
    "id" SERIAL NOT NULL,
    "portfolio_id" TEXT NOT NULL,
    "visitor_ip" TEXT NOT NULL,
    "entrance_time" TIMESTAMPTZ(3) NOT NULL,
    "exit_time" TIMESTAMPTZ(3),
    "time_spent" INTEGER,

    CONSTRAINT "portfolio_visits_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "visitors" (
    "id" SERIAL NOT NULL,
    "ip_address" TEXT,
    "user_agent" TEXT,
    "timestamp" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "visitors_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "careers" (
    "id" SERIAL NOT NULL,
    "experience_time" TEXT NOT NULL,
    "experience_time_type" TEXT NOT NULL,
    "job_title" TEXT NOT NULL,
    "required_skills" TEXT NOT NULL,
    "job_description" TEXT NOT NULL,
    "job_responsibilities" TEXT NOT NULL,
    "education" TEXT,
    "deadline" TIMESTAMPTZ(3) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "careers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "skills" (
    "id" SERIAL NOT NULL,
    "skill_name" TEXT NOT NULL,

    CONSTRAINT "skills_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "career_skills" (
    "id" SERIAL NOT NULL,
    "career_id" INTEGER NOT NULL,
    "skill_id" INTEGER NOT NULL,

    CONSTRAINT "career_skills_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "job_post_responses" (
    "id" SERIAL NOT NULL,
    "responder_name" TEXT NOT NULL,
    "country" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "portfolio_link" TEXT NOT NULL,
    "cv_link" TEXT,
    "cv_file_path" TEXT,
    "additional_details" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "job_id" INTEGER,

    CONSTRAINT "job_post_responses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "uploaded_cvs" (
    "id" SERIAL NOT NULL,
    "file_path" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "job_id" INTEGER NOT NULL,

    CONSTRAINT "uploaded_cvs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "forms" (
    "id" SERIAL NOT NULL,
    "form_title" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "forms_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "form_fields" (
    "id" SERIAL NOT NULL,
    "field_type" TEXT NOT NULL,
    "field_name" TEXT NOT NULL,
    "placeholder" TEXT,
    "is_required" BOOLEAN NOT NULL DEFAULT false,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "optional_text" TEXT,
    "form_id" INTEGER NOT NULL,

    CONSTRAINT "form_fields_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "radio_and_checkbox" (
    "id" SERIAL NOT NULL,
    "option_name" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL,
    "field_id" INTEGER NOT NULL,
    "form_id" INTEGER NOT NULL,

    CONSTRAINT "radio_and_checkbox_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "form_responses" (
    "id" SERIAL NOT NULL,
    "field_response" TEXT,
    "response_id" TEXT NOT NULL,
    "response_time" TIMESTAMPTZ(3) NOT NULL,
    "form_id" INTEGER NOT NULL,
    "field_id" INTEGER NOT NULL,

    CONSTRAINT "form_responses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "airly_forms_file_uploads" (
    "id" SERIAL NOT NULL,
    "saved_file_name" TEXT NOT NULL,
    "original_file_name" TEXT NOT NULL,
    "field_id" INTEGER NOT NULL,
    "form_id" INTEGER NOT NULL,

    CONSTRAINT "airly_forms_file_uploads_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "career_form" (
    "id" SERIAL NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "form_id" INTEGER NOT NULL,

    CONSTRAINT "career_form_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "career_form_responses" (
    "id" SERIAL NOT NULL,
    "field_name" TEXT NOT NULL,
    "field_response" TEXT,
    "response_id" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "form_id" INTEGER NOT NULL,
    "job_id" INTEGER NOT NULL,

    CONSTRAINT "career_form_responses_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "blog_post_created_by_idx" ON "blog_post"("created_by");

-- CreateIndex
CREATE INDEX "portfolio_pictures_portfolio_image_id_idx" ON "portfolio_pictures"("portfolio_image_id");

-- CreateIndex
CREATE INDEX "portfolio_tags_portfolio_tag_id_idx" ON "portfolio_tags"("portfolio_tag_id");

-- CreateIndex
CREATE INDEX "portfolio_visits_portfolio_id_idx" ON "portfolio_visits"("portfolio_id");

-- CreateIndex
CREATE INDEX "visitors_ip_address_idx" ON "visitors"("ip_address");

-- CreateIndex
CREATE INDEX "career_skills_career_id_idx" ON "career_skills"("career_id");

-- CreateIndex
CREATE INDEX "career_skills_skill_id_idx" ON "career_skills"("skill_id");

-- CreateIndex
CREATE INDEX "job_post_responses_job_id_idx" ON "job_post_responses"("job_id");

-- CreateIndex
CREATE INDEX "uploaded_cvs_job_id_idx" ON "uploaded_cvs"("job_id");

-- CreateIndex
CREATE INDEX "form_fields_form_id_idx" ON "form_fields"("form_id");

-- CreateIndex
CREATE INDEX "radio_and_checkbox_field_id_idx" ON "radio_and_checkbox"("field_id");

-- CreateIndex
CREATE INDEX "radio_and_checkbox_form_id_idx" ON "radio_and_checkbox"("form_id");

-- CreateIndex
CREATE INDEX "form_responses_response_id_idx" ON "form_responses"("response_id");

-- CreateIndex
CREATE INDEX "form_responses_form_id_idx" ON "form_responses"("form_id");

-- CreateIndex
CREATE INDEX "form_responses_field_id_idx" ON "form_responses"("field_id");

-- CreateIndex
CREATE INDEX "airly_forms_file_uploads_field_id_idx" ON "airly_forms_file_uploads"("field_id");

-- CreateIndex
CREATE INDEX "airly_forms_file_uploads_form_id_idx" ON "airly_forms_file_uploads"("form_id");

-- CreateIndex
CREATE INDEX "career_form_form_id_idx" ON "career_form"("form_id");

-- CreateIndex
CREATE INDEX "career_form_responses_job_id_idx" ON "career_form_responses"("job_id");

-- CreateIndex
CREATE INDEX "career_form_responses_form_id_idx" ON "career_form_responses"("form_id");

-- AddForeignKey
ALTER TABLE "blog_post" ADD CONSTRAINT "blog_post_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "portfolio_pictures" ADD CONSTRAINT "portfolio_pictures_portfolio_image_id_fkey" FOREIGN KEY ("portfolio_image_id") REFERENCES "portfolio"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "portfolio_tags" ADD CONSTRAINT "portfolio_tags_portfolio_tag_id_fkey" FOREIGN KEY ("portfolio_tag_id") REFERENCES "portfolio"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "portfolio_visits" ADD CONSTRAINT "portfolio_visits_portfolio_id_fkey" FOREIGN KEY ("portfolio_id") REFERENCES "portfolio"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "career_skills" ADD CONSTRAINT "career_skills_career_id_fkey" FOREIGN KEY ("career_id") REFERENCES "careers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "career_skills" ADD CONSTRAINT "career_skills_skill_id_fkey" FOREIGN KEY ("skill_id") REFERENCES "skills"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "job_post_responses" ADD CONSTRAINT "job_post_responses_job_id_fkey" FOREIGN KEY ("job_id") REFERENCES "careers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "uploaded_cvs" ADD CONSTRAINT "uploaded_cvs_job_id_fkey" FOREIGN KEY ("job_id") REFERENCES "careers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "form_fields" ADD CONSTRAINT "form_fields_form_id_fkey" FOREIGN KEY ("form_id") REFERENCES "forms"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "radio_and_checkbox" ADD CONSTRAINT "radio_and_checkbox_field_id_fkey" FOREIGN KEY ("field_id") REFERENCES "form_fields"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "radio_and_checkbox" ADD CONSTRAINT "radio_and_checkbox_form_id_fkey" FOREIGN KEY ("form_id") REFERENCES "forms"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "form_responses" ADD CONSTRAINT "form_responses_form_id_fkey" FOREIGN KEY ("form_id") REFERENCES "forms"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "form_responses" ADD CONSTRAINT "form_responses_field_id_fkey" FOREIGN KEY ("field_id") REFERENCES "form_fields"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "airly_forms_file_uploads" ADD CONSTRAINT "airly_forms_file_uploads_field_id_fkey" FOREIGN KEY ("field_id") REFERENCES "form_fields"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "airly_forms_file_uploads" ADD CONSTRAINT "airly_forms_file_uploads_form_id_fkey" FOREIGN KEY ("form_id") REFERENCES "forms"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "career_form" ADD CONSTRAINT "career_form_form_id_fkey" FOREIGN KEY ("form_id") REFERENCES "forms"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "career_form_responses" ADD CONSTRAINT "career_form_responses_job_id_fkey" FOREIGN KEY ("job_id") REFERENCES "careers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "career_form_responses" ADD CONSTRAINT "career_form_responses_form_id_fkey" FOREIGN KEY ("form_id") REFERENCES "forms"("id") ON DELETE CASCADE ON UPDATE CASCADE;
