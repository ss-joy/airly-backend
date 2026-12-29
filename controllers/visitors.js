const prisma = require("../lib/prisma");
const { utcDate } = require("../lib/parse");
const { addCountryCodesAndNames } = require("../lib/index.js");

const getVisitorIp = (req) =>
  req.headers["x-real-ip"] ||
  req.headers["x-forwarded-for"] ||
  req.socket.remoteAddress;

/** Map of portfolio id -> { timeSpent, visitorIps }. Time is in milliseconds. */
async function getVisitStats() {
  const groups = await prisma.portfolioVisit.groupBy({
    by: ["portfolioId", "visitorIp"],
    _sum: { timeSpent: true },
  });

  const stats = new Map();
  for (const { portfolioId, visitorIp, _sum } of groups) {
    const entry = stats.get(portfolioId) ?? {
      timeSpent: 0,
      visitorIps: new Set(),
    };
    entry.timeSpent += _sum.timeSpent ?? 0;
    entry.visitorIps.add(visitorIp);
    stats.set(portfolioId, entry);
  }
  return stats;
}

exports.getVisitorIp = getVisitorIp;
exports.getVisitStats = getVisitStats;

exports.visitors = async (req, res) => {
  try {
    const visitors = await prisma.visitor.findMany({ orderBy: { id: "asc" } });
    const rows = visitors.map((visitor) => ({
      count: 1,
      id: visitor.id,
      ip_address: visitor.ipAddress,
      timestamp: visitor.timestamp,
    }));
    return res.json(addCountryCodesAndNames(rows));
  } catch (error) {
    console.error("Error fetching visitor count:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

exports.getTopPortfolios = async (req, res) => {
  try {
    const [portfolios, visitStats] = await Promise.all([
      prisma.portfolio.findMany({ select: { id: true, name: true } }),
      getVisitStats(),
    ]);

    // Portfolios that share a name are counted together
    const byName = new Map();
    for (const { id, name } of portfolios) {
      const total = byName.get(name) ?? { timeSpent: 0, visitorIps: new Set() };
      const stats = visitStats.get(id);
      total.timeSpent += stats?.timeSpent ?? 0;
      stats?.visitorIps.forEach((ip) => total.visitorIps.add(ip));
      byName.set(name, total);
    }

    const result = [...byName]
      .map(([name, { timeSpent, visitorIps }]) => ({
        portfolio_name: name,
        visitor_count: visitorIps.size,
        total_time_spent: Math.floor(timeSpent / 60000), // minutes
      }))
      .sort((a, b) => b.visitor_count - a.visitor_count);

    return res.json(result);
  } catch (error) {
    console.error("Error getting top portfolios:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

exports.setPortfoliovisitors = async (req, res) => {
  try {
    const { portfolioId, entranceTime } = req.body;
    await prisma.portfolioVisit.create({
      data: {
        portfolioId,
        visitorIp: getVisitorIp(req),
        entranceTime: utcDate(entranceTime),
      },
    });
    return res.json(portfolioId);
  } catch (error) {
    console.error("Error recording entrance:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

exports.exitPortfoliovisitors = async (req, res) => {
  try {
    const { portfolioId } = req.body;
    const entranceTime = utcDate(req.body.entranceTime);
    const exitTime = utcDate(req.body.exitTime);

    await prisma.portfolioVisit.create({
      data: {
        portfolioId,
        visitorIp: getVisitorIp(req),
        entranceTime,
        exitTime,
        timeSpent: exitTime - entranceTime,
      },
    });
    return res.status(200).end();
  } catch (error) {
    console.error("Error recording exit:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
