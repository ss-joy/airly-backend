const path = require("path");
const { getConnection } = require("../lib/db-with-promise");

exports.storage = (req, res) => {
  const imagePath = path.join(__dirname, "../uploads", req.params.fileName);
  res.sendFile(imagePath);
};

exports.sendCvFiles = async (req, res) => {
  const db = await getConnection();
  try {
    const findFilePathQuery = `
        SELECT *
        FROM uploaded_cvs
        WHERE file_path = ?;  
    `;
    const [resp] = await db.query(findFilePathQuery, [req.params.fileId]);
    console.log(resp);
    if (resp.length === 0) {
      return res.status(404).json({
        message: "The cv file could not be found on our system",
      });
    }

    const imagePath = path.join(
      __dirname,
      "../uploads/job-applications",
      resp[0].file_path
    );
    await db.end();

    return res.sendFile(imagePath);
  } catch (error) {
    await db.end();

    console.log(error);
    res.status(500).json({
      message: "Something went wrong...",
    });
  }
};
