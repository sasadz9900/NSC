/**
 * Database constants, status types, and validation helpers
 * for SQLite-compatible Prisma models.
 */

// 1. Administrator User Roles
export const AdminRole = {
  SUPER_ADMIN: "SUPER_ADMIN",
  PRESIDENT: "PRESIDENT",
  VICE_PRESIDENT: "VICE_PRESIDENT",
  SECRETARY: "SECRETARY",
  EXECUTIVE_ADMIN: "EXECUTIVE_ADMIN",
} as const;

export type AdminRole = (typeof AdminRole)[keyof typeof AdminRole];

export const VALID_ADMIN_ROLES = Object.values(AdminRole);

export function isValidAdminRole(role: string): role is AdminRole {
  return VALID_ADMIN_ROLES.includes(role as AdminRole);
}

// 2. Application Review Statuses
export const ApplicationStatus = {
  PENDING: "PENDING",
  ACCEPTED: "ACCEPTED",
  REJECTED: "REJECTED",
} as const;

export type ApplicationStatus =
  (typeof ApplicationStatus)[keyof typeof ApplicationStatus];

export const VALID_APPLICATION_STATUSES = Object.values(ApplicationStatus);

export function isValidApplicationStatus(
  status: string
): status is ApplicationStatus {
  return VALID_APPLICATION_STATUSES.includes(status as ApplicationStatus);
}

// 3. Member Statuses
export const MemberStatus = {
  ACTIVE: "ACTIVE",
  INACTIVE: "INACTIVE",
  ALUMNI: "ALUMNI",
  SUSPENDED: "SUSPENDED",
} as const;

export type MemberStatus = (typeof MemberStatus)[keyof typeof MemberStatus];

export const VALID_MEMBER_STATUSES = Object.values(MemberStatus);

export function isValidMemberStatus(status: string): status is MemberStatus {
  return VALID_MEMBER_STATUSES.includes(status as MemberStatus);
}

// 4. Attendance Statuses
export const AttendanceStatus = {
  PRESENT: "PRESENT",
  ABSENT: "ABSENT",
  EXCUSED: "EXCUSED",
} as const;

export type AttendanceStatus =
  (typeof AttendanceStatus)[keyof typeof AttendanceStatus];

export const VALID_ATTENDANCE_STATUSES = Object.values(AttendanceStatus);

export function isValidAttendanceStatus(
  status: string
): status is AttendanceStatus {
  return VALID_ATTENDANCE_STATUSES.includes(status as AttendanceStatus);
}

// 5. Official NSC Departments Metadata
export interface DepartmentSeedData {
  name: string;
  slug: string;
  description: string;
}

export const NSC_DEPARTMENTS: readonly DepartmentSeedData[] = [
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
] as const;
