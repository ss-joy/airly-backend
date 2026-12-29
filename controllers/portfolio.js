const prisma = require("../lib/prisma");
const { removeUploads } = require("../lib/uploads");
const { getVisitStats } = require("./visitors.js");

exports.createPortfolio = async (req, res) => {
  const { name, desc } = req.body;

  try {
    const portfolio = await prisma.portfolio.create({
      data: { name, desc, coverImage: req.file?.filename },
    });
    return res.status(201).send({
      message: "Portfolio Added!",
      portfolioId: portfolio.id,
    });
  } catch (err) {
    return res.status(400).send({ message: err });
  }
};

exports.updatePortfolio = async (req, res) => {
  const { id, name, desc } = req.body;
  const newCoverImage = req.file?.filename;

  try {
    const portfolio = await prisma.portfolio.findUnique({ where: { id } });
    if (!portfolio) {
      return res.status(404).send({ message: "Portfolio not found" });
    }

    await prisma.portfolio.update({
      where: { id },
      data: {
        name,
        desc,
        coverImage: newCoverImage ?? portfolio.coverImage,
        createdAt: new Date(),
      },
    });

    if (newCoverImage) await removeUploads([portfolio.coverImage]);

    return res.status(201).send({
      message: "Portfolio updated!",
      portfolioId: id,
    });
  } catch (err) {
    return res.status(400).send({ message: err });
  }
};

exports.updateSortingPortfolio = async (req, res) => {
  try {
    await prisma.$transaction(
      req.body.items.map((item, index) =>
        prisma.portfolio.updateMany({
          where: { id: item.id },
          data: { sortedOrder: index },
        })
      )
    );
    return res.status(201).send({ message: "Portfolio Sorted!" });
  } catch (err) {
    console.error("Error updating portfolio:", err);
    return res.status(400).send({ message: "Error updating portfolio" });
  }
};

function formatTime(milliseconds) {
  const seconds = Math.floor(milliseconds / 1000);
  if (seconds < 60) return `${seconds} sec`;

  const minutes = Math.floor(seconds / 60);
  if (minutes < 30) return `${minutes} min ${seconds % 60} sec`;

  return `${Math.floor(minutes / 60)} hr ${minutes % 60} min`;
}

exports.getPortfolios = async (req, res) => {
  try {
    const [rows, visitStats] = await Promise.all([
      prisma.portfolio.findMany({
        include: {
          pictures: {
            select: { id: true, image: true },
            orderBy: { sortedOrder: "asc" },
          },
          tags: { select: { id: true, tag: true } },
        },
        orderBy: { sortedOrder: "asc" },
      }),
      getVisitStats(),
    ]);

    const portfolios = rows.map((row) => {
      const stats = visitStats.get(row.id);
      return {
        id: row.id,
        name: row.name,
        desc: row.desc,
        coverImage: row.coverImage,
        createdAt: row.createdAt,
        portfolio_pictures: row.pictures,
        portfolio_tags: row.tags,
        totalSpentTime: formatTime(stats?.timeSpent ?? 0),
        totalVisitor: stats?.visitorIps.size ?? 0,
      };
    });

    return res.status(200).json({ portfolios });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Internal server error." });
  }
};

exports.deletePortfolioById = async (req, res) => {
  const portfolioId = req.body.portfolioId?.portfolioId;
  if (!portfolioId) {
    return res.status(400).json({ error: "Invalid Portfolio" });
  }

  try {
    // Pictures, tags and visits are deleted with it (onDelete: Cascade)
    const portfolio = await prisma.portfolio.delete({
      where: { id: portfolioId },
      include: { pictures: true },
    });

    await removeUploads([
      portfolio.coverImage,
      ...portfolio.pictures.map((picture) => picture.image),
    ]);

    return res.status(200).send({
      message: "Portfolio delete successfully!",
    });
  } catch (err) {
    if (err.code === "P2025") {
      return res.status(404).json({ error: "Portfolio item not found" });
    }
    return res.status(400).send({ message: err });
  }
};
