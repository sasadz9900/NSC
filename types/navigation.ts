export interface NavItem {
  id: string;
  label: string;
  href: string;
  badge?: string;
  isExternal?: boolean;
}

export type SectionKey =
  | "hero"
  | "origin"
  | "discovery"
  | "initiatives"
  | "expeditions"
  | "connect";

