const path = require("path");
const { getConnection } = require("../lib/db-with-promise");
const { unlink } = require("fs/promises");

function getTime() {
  return `Time: ${new Date().toLocaleTimeString()}, Date: ${new Date().toDateString()}`;
}
//interval is 5 days
function daysInMilliSeconds(day) {
  return day * 24 * 60 * 60 * 1000;
}

exports.deleteCvFilesAfterSomeInterval = async () => {
  console.log("Task funcion called successfully@", getTime());
  const db = await getConnection();
  try {
    const getAllCvsQuery = `
        SELECT * FROM uploaded_cvs;
   `;
    const [cvResult] = await db.query(getAllCvsQuery);

    const expiredCvs = [];
    cvResult.forEach((cv) => {
      if (
        new Date().getTime() >=
        new Date(cv.created_at).getTime() + daysInMilliSeconds(5)
      ) {
        expiredCvs.push({ cvId: cv.id, cvName: cv.file_path });
      }
    });

    //no file is expired yet
    if (expiredCvs.length === 0) {
      console.log("No files were deleted@", getTime());
      await db.end();
      return;
    }

    // cleanup database
    const deleteCvById = `
        DELETE FROM uploaded_cvs WHERE id = ?;
    `;

    for (const cv of expiredCvs) {
      await db.query(deleteCvById, [cv.cvId]);
    }

    // cleanup local filesystem
    for (const cv of expiredCvs) {
      const filePath = path.join(
        __dirname,
        "..",
        "uploads",
        "job-applications",
        cv.cvName
      );

      await unlink(filePath);
    }
    console.log(
      `Successfully ran task. ${expiredCvs.length} files were deleted@`,
      getTime()
    );
    await db.end();
  } catch (error) {
    await db.end();

    console.log(
      "Some error happened when trying to delete cv files@",
      getTime()
    );
    console.log(error);
  }
};
