/**
 * Fills the database with a super admin and the demo portfolio and blog content.
 * Safe to run more than once: existing rows are left unchanged.
 */
const bcrypt = require("bcryptjs");
const prisma = require("../lib/prisma");
const { portfolios, pictures, tags, blogPosts } = require("./seed-data.json");

async function main() {
  const { SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD } = process.env;
  if (!SEED_ADMIN_EMAIL || !SEED_ADMIN_PASSWORD) {
    throw new Error("Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD in .env first.");
  }

  const email = SEED_ADMIN_EMAIL.toLowerCase();
  const admin = await prisma.user.upsert({
    where: { email },
    update: {},
    create: {
      name: "Airly Super Admin",
      email,
      password: await bcrypt.hash(SEED_ADMIN_PASSWORD, 10),
      role: "superAdmin",
    },
  });

  const skipDuplicates = true;
  await prisma.portfolio.createMany({ data: portfolios, skipDuplicates });
  await prisma.portfolioPicture.createMany({ data: pictures, skipDuplicates });
  await prisma.portfolioTag.createMany({ data: tags, skipDuplicates });
  await prisma.blogPost.createMany({
    data: blogPosts.map((post) => ({ ...post, authorId: admin.id })),
    skipDuplicates,
  });

  console.log(
    `Seeded ${portfolios.length} portfolios and ${blogPosts.length} blog posts. Admin: ${email}`
  );
}

main()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
