const path = require("path");
const prisma = require("../lib/prisma");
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
  try {
    const expiredCvs = await prisma.uploadedCv.findMany({
      where: { createdAt: { lte: new Date(Date.now() - daysInMilliSeconds(5)) } },
    });

    //no file is expired yet
    if (expiredCvs.length === 0) {
      console.log("No files were deleted@", getTime());
      return;
    }

    // cleanup database
    await prisma.uploadedCv.deleteMany({
      where: { id: { in: expiredCvs.map((cv) => cv.id) } },
    });

    // cleanup local filesystem
    for (const cv of expiredCvs) {
      await unlink(
        path.join(__dirname, "..", "uploads", "job-applications", cv.filePath)
      );
    }
    console.log(
      `Successfully ran task. ${expiredCvs.length} files were deleted@`,
      getTime()
    );
  } catch (error) {
    console.log(
      "Some error happened when trying to delete cv files@",
      getTime()
    );
    console.log(error);
  }
};
