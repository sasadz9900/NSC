import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const NSC_DEPARTMENTS = [
  {
    name: "Peda",
    slug: "peda",
    description:
      "Pedagogical activities, biology tutorials, scientific workshops, and peer learning support.",
  },
  {
    name: "Event",
    slug: "event",
    description:
      "Planning, organization, logistics, and hosting of club exhibitions, conferences, and scientific symposiums.",
  },
  {
    name: "Montage",
    slug: "montage",
    description:
      "Video editing, audio mixing, multimedia production, storytelling, and digital content creation.",
  },
  {
    name: "Design",
    slug: "design",
    description:
      "Graphic design, visual identity, branding, posters, UI/UX, and artistic scrapbook assets.",
  },
  {
    name: "Sport",
    slug: "sport",
    description:
      "Sports tournaments, wellness events, team-building physical activities, and competitions.",
  },
  {
    name: "Relation Intern et Extern",
    slug: "relation-intern-extern",
    description:
      "Internal club coordination, university faculty liaisons, external sponsorships, and communications.",
  },
];

async function main() {
  console.log("🌱 Starting NSC database seeding...");

  for (const dept of NSC_DEPARTMENTS) {
    const upserted = await prisma.department.upsert({
      where: { slug: dept.slug },
      update: {
        name: dept.name,
        description: dept.description,
      },
      create: {
        name: dept.name,
        slug: dept.slug,
        description: dept.description,
      },
    });

    console.log(` ✅ Department seeded: [${upserted.name}] (slug: ${upserted.slug})`);
  }

  const count = await prisma.department.count();
  console.log(`✨ Seeding completed successfully. Total departments in database: ${count}`);
}

main()
  .catch((e) => {
    console.error("❌ Error during database seeding:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
