const notFoundHandler = (_req, res) => {
  return res.status(400).json({
    message: "The requested resource was not found",
  });
};

module.exports = { notFoundHandler };
