const prisma = require("../lib/prisma");

const findPortfolioWithTags = (portfolioId) =>
  prisma.portfolio.findUnique({
    where: { id: portfolioId },
    include: { tags: true },
  });

exports.createPortfolioTags = async (req, res) => {
  const { portfolioId, tags } = req.body;

  try {
    const portfolio = await findPortfolioWithTags(portfolioId);
    if (!portfolio) {
      return res.status(400).send({
        message: "Invalid! Portfolio Not found",
      });
    }

    // Skip tags the portfolio already has, ignoring upper and lower case
    const seen = new Set(portfolio.tags.map(({ tag }) => tag.toLowerCase()));
    const newTags = [];
    for (const { tag } of tags) {
      const key = tag.label.toLowerCase();
      if (!seen.has(key)) newTags.push({ portfolioId, tag: tag.label });
      seen.add(key);
    }

    await prisma.portfolioTag.createMany({ data: newTags });

    return res.status(201).send({
      message: "Portfolio Tags Added!",
    });
  } catch (error) {
    return res.status(500).send({
      message: "Internal Server Error",
    });
  }
};

exports.updatePortfolioTags = async (req, res) => {
  const { portfolioId, tags } = req.body;

  try {
    const portfolio = await findPortfolioWithTags(portfolioId);
    if (!portfolio) {
      return res.status(400).send({
        message: "Invalid! Portfolio Not found",
      });
    }

    const wanted = tags.map(({ tag }) => tag);
    const current = portfolio.tags.map(({ tag }) => tag);

    await prisma.$transaction([
      prisma.portfolioTag.deleteMany({
        where: { portfolioId, tag: { notIn: wanted } },
      }),
      prisma.portfolioTag.createMany({
        data: wanted
          .filter((tag) => !current.includes(tag))
          .map((tag) => ({ portfolioId, tag })),
      }),
    ]);

    return res.status(201).send({
      message: "Portfolio Tags Updated!",
    });
  } catch (err) {
    return res.status(400).send({ message: err });
  }
};
