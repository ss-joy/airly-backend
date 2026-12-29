const path = require("path");
const { mkdirSync } = require("fs");
const { unlink } = require("fs/promises");

const UPLOADS_DIR = path.join(__dirname, "..", "uploads");

// The uploads folder is not in git, so create it (and its subfolders) when missing
for (const folder of ["job-applications", "airly-form-file-uploads"]) {
  mkdirSync(path.join(UPLOADS_DIR, folder), { recursive: true });
}

/** Deletes uploaded files. A file that can't be deleted is only logged. */
async function removeUploads(fileNames) {
  await Promise.all(
    fileNames.filter(Boolean).map((fileName) =>
      unlink(path.join(UPLOADS_DIR, fileName)).catch((error) => {
        console.error("Error deleting file:", error);
      })
    )
  );
}

module.exports = { UPLOADS_DIR, removeUploads };
