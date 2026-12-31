import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const email = "demo@knotion.app";
const collectionId = "clsample123456789";
const linkId = "lksample123456789";

try {
  console.log("Seeding database...");
  const { id: ownerId, name } = await prisma.user.upsert({
    where: { email },
    update: {},
    create: { email, name: "Demo User" },
  });
  console.log(`Created demo user: ${name} (${ownerId})`);

  const collection = await prisma.collection.upsert({
    where: { id: collectionId },
    update: {},
    create: { id: collectionId, name: "Getting Started", ownerId },
  });
  console.log(`Created sample collection: ${collection.name}`);

  const tags = await Promise.all(
    ["tutorial", "important", "reference"].map((name) => {
      const data = { ownerId, name };
      return prisma.tag.upsert({
        where: { ownerId_name: data },
        update: {},
        create: data,
      });
    }),
  );
  console.log(`Created ${tags.length} sample tags`);

  const link = await prisma.link.upsert({
    where: { id: linkId },
    update: {},
    create: {
      id: linkId,
      ownerId,
      url: "https://github.com/francisbrero/Knotion",
      title: "HighlightClub on GitHub",
      description: "Source code and setup instructions for HighlightClub",
    },
  });
  console.log(`Created sample link: ${link.title}`);

  await prisma.linkCollection.createMany({
    data: { linkId, collectionId },
    skipDuplicates: true,
  });
  if (tags[0]) {
    await prisma.linkTag.createMany({
      data: { linkId, tagId: tags[0].id },
      skipDuplicates: true,
    });
  }
  console.log("✅ Database seeded successfully!");
} catch (error) {
  console.error("Error seeding database:", error);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
