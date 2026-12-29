const prisma = require("../lib/prisma");
const { removeUploads } = require("../lib/uploads");

const toPictures = (files, portfolioId) =>
  files.map((file, index) => ({
    portfolioId,
    image: file.filename,
    sortedOrder: index,
  }));

exports.createPortfolioImages = async (req, res) => {
  const { portfolioId } = req.body;

  try {
    const portfolio = await prisma.portfolio.findUnique({
      where: { id: portfolioId },
    });
    if (!portfolio) {
      return res.status(400).send({
        message: "Invalid portfolio not found",
      });
    }

    await prisma.portfolioPicture.createMany({
      data: toPictures(req.files, portfolioId),
    });

    return res.status(201).send({
      message: "Portfolio Images Added!",
    });
  } catch (err) {
    return res.status(400).send({ message: err });
  }
};

exports.updatePortfolioImages = async (req, res) => {
  const { portfolioId } = req.body;

  try {
    const oldPictures = await prisma.portfolioPicture.findMany({
      where: { portfolioId },
    });

    await prisma.$transaction([
      prisma.portfolioPicture.deleteMany({ where: { portfolioId } }),
      prisma.portfolioPicture.createMany({
        data: toPictures(req.files, portfolioId),
      }),
    ]);

    await removeUploads(oldPictures.map((picture) => picture.image));

    return res.status(201).send({
      message: "Portfolio Images Updated!",
    });
  } catch (err) {
    return res.status(400).send({ message: err });
  }
};
