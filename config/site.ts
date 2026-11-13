export const siteConfig = {
  name: "A Journey Inside NSC",
  shortName: "NSC Experience",
  description:
    "An interactive, immersive 3D digital journey inside the Natural Sciences Club (NSC), University of Blida 1, Algeria.",
  clubName: "Natural Sciences Club",
  clubAcronym: "NSC",
  institution: "University of Saad Dahlab Blida 1",
  faculty: "Faculty of Natural and Life Sciences",
  location: "Blida, Algeria",
  url: "https://nsc-blida.org",
  links: {
    github: "https://github.com/nsc-blida",
    instagram: "https://instagram.com/nsc.blida1",
    facebook: "https://facebook.com/nsc.blida1",
    linkedin: "https://linkedin.com/company/nsc-blida1",
  },
  meta: {
    creator: "NSC Technical & Creative Team",
    keywords: [
      "Natural Sciences Club",
      "NSC",
      "Blida 1 University",
      "Algeria",
      "Biology",
      "Ecology",
      "Earth Sciences",
      "3D Interactive Experience",
      "Three.js",
      "Science Education",
    ],
  },
} as const;

export type SiteConfig = typeof siteConfig;

