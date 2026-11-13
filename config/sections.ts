import type { NavItem, SectionKey } from "@/types/navigation";

export interface SectionDefinition {
  key: SectionKey;
  id: string;
  order: number;
  label: string;
  description: string;
}

/**
 * Architectural landmarks for the narrative sections of "A Journey Inside NSC".
 * Defines structure and ordering for the scroll timeline without fabricating content.
 */
export const narrativeSections: readonly SectionDefinition[] = [
  {
    key: "hero",
    id: "section-hero",
    order: 0,
    label: "Introduction",
    description: "Initial viewpoint and spatial prologue into the Natural Sciences Club.",
  },
  {
    key: "origin",
    id: "section-origin",
    order: 1,
    label: "Foundation",
    description: "Genesis at the University of Blida 1 and foundational vision.",
  },
  {
    key: "discovery",
    id: "section-discovery",
    order: 2,
    label: "Scientific Spheres",
    description: "Core biological, ecological, and earth science domains.",
  },
  {
    key: "initiatives",
    id: "section-initiatives",
    order: 3,
    label: "Initiatives",
    description: "Workshops, scientific expositions, and collaborative projects.",
  },
  {
    key: "expeditions",
    id: "section-expeditions",
    order: 4,
    label: "Field Research",
    description: "Field studies, botanical explorations, and environmental actions.",
  },
  {
    key: "connect",
    id: "section-connect",
    order: 5,
    label: "Access Portal",
    description: "Membership avenues, academic collaborations, and community links.",
  },
] as const;

export const mainNavigationItems: readonly NavItem[] = narrativeSections.map(
  (sec) => ({
    id: sec.id,
    label: sec.label,
    href: `#${sec.id}`,
  })
);

