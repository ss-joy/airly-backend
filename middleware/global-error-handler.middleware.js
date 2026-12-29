const { AppError } = require("../lib/app-error");

const handleErrors = (error, _req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }

  const message =
    error instanceof Error || error instanceof AppError
      ? error.message
      : "Something went wrong on the server. Please try again";

  const statusCode = error instanceof AppError ? error?.statusCode : 500;

  return res.status(statusCode).json({
    message,
  });
};

module.exports = { handleErrors };
