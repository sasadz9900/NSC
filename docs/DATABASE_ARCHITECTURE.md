# NSC Database Architecture & Specifications

**Project**: Natural Sciences Club (NSC) Administration Platform  
**Phase**: Phase 1 — Database Foundation  
**Engine**: SQLite via Prisma ORM (`v6.19.3`)  
**Target Environment**: Local development & Future Node.js VPS with persistent disk storage

---

## 1. Executive Overview

This document specifies the database foundation for the Natural Sciences Club (NSC) Administration Panel. It establishes a relational data model designed to support membership management, application reviews, department coordination, meeting attendance, and administrative audit logging without breaking or modifying the public website experience.

```
┌────────────────────────────────────────────────────────┐
│             Next.js 16.4.5 App Router                  │
│       (React 19 / TypeScript 5 / Turbopack)            │
└──────────────────────────┬─────────────────────────────┘
                           │
                           ▼
┌────────────────────────────────────────────────────────┐
│               lib/prisma.ts (Singleton)                │
│    (Global client instance caching for dev hot reload) │
└──────────────────────────┬─────────────────────────────┘
                           │
                           ▼
┌────────────────────────────────────────────────────────┐
│              Prisma ORM Client v6.19.3                 │
│         (Typed Queries, Indexing & Relations)          │
└──────────────────────────┬─────────────────────────────┘
                           │
                           ▼
┌────────────────────────────────────────────────────────┐
│             SQLite Engine (prisma/dev.db)              │
│       (Configurable via DATABASE_URL environment)      │
└────────────────────────────────────────────────────────┘
```

---

## 2. Technology Stack & Configuration

| Component | Specification | File Reference |
| :--- | :--- | :--- |
| **Database Engine** | SQLite (File-based relational database) | `prisma/dev.db` (gitignored) |
| **ORM** | Prisma ORM `v6.19.3` | [prisma/schema.prisma](file:///c:/Users/MED%20HIGH%20TECH/Documents/local/prisma/schema.prisma) |
| **Client Singleton** | Next.js HMR-safe PrismaClient | [lib/prisma.ts](file:///c:/Users/MED%20HIGH%20TECH/Documents/local/lib/prisma.ts) |
| **Validation & Types** | Strict TypeScript enums & constants | [lib/constants/db.ts](file:///c:/Users/MED%20HIGH%20TECH/Documents/local/lib/constants/db.ts) |
| **Seed Engine** | Idempotent Upsert Script via `tsx` | [prisma/seed.ts](file:///c:/Users/MED%20HIGH%20TECH/Documents/local/prisma/seed.ts) |
| **Migration History** | Tracked SQL migrations | [prisma/migrations/](file:///c:/Users/MED%20HIGH%20TECH/Documents/local/prisma/migrations) |

### 2.1 Prisma Client Singleton (`lib/prisma.ts`)

Next.js in development mode hot-reloads server code upon file edits, which can inadvertently instantiate hundreds of unclosed database connections. The singleton in [lib/prisma.ts](file:///c:/Users/MED%20HIGH%20TECH/Documents/local/lib/prisma.ts) attaches the `PrismaClient` instance to `globalThis` in development:

```typescript
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log:
      process.env.NODE_ENV === "development"
        ? ["query", "error", "warn"]
        : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

export default prisma;
```

---

## 3. Schema & Relational Model

The schema implements relational integrity across 8 core models, replacing raw unstructured JSON arrays with foreign keys and join tables.

### 3.1 Entity Relationship Diagram

```mermaid
erDiagram
    AdminUser ||--o{ Application : "reviews (reviewedById)"
    AdminUser ||--o{ AttendanceEvent : "creates (createdById)"
    AdminUser ||--o{ AuditLog : "records (actorId)"
    
    Application ||--o| Member : "promoted to (applicationId)"
    Application ||--o{ ApplicationDepartmentChoice : "has"
    Department ||--o{ ApplicationDepartmentChoice : "selected by"
    
    Member ||--o{ DepartmentMembership : "belongs to"
    Department ||--o{ DepartmentMembership : "contains"
    
    Member ||--o{ Department : "heads (headMemberId)"
    
    Department ||--o{ AttendanceEvent : "hosts"
    AttendanceEvent ||--o{ AttendanceRecord : "includes"
    Member ||--o{ AttendanceRecord : "attends"
```

### 3.2 Model Definitions

#### 1. `AdminUser`
Administrative staff and executive officers of the club.
- `id` (String, Primary Key, cuid)
- `name` (String)
- `email` (String, Unique, Indexed)
- `passwordHash` (String)
- `role` (String, Required without default, Indexed)
  - Allowed values: `SUPER_ADMIN`, `PRESIDENT`, `VICE_PRESIDENT`, `SECRETARY`, `EXECUTIVE_ADMIN`.
- `isActive` (Boolean, Default: `true`)
- `createdAt` / `updatedAt` (DateTime)

#### 2. `Application`
Incoming membership requests submitted from the public `/be-a-member` form.
- `id` (String, Primary Key, cuid)
- `applicationId` (String, Unique, Indexed) — e.g. `NSC-EXAMPLE01`
- `firstName` / `lastName` (String)
- `phone` (String, Indexed) — Algerian format (+213)
- `email` (String, Indexed)
- `status` (String, Default: `"PENDING"`, Indexed)
  - Allowed values: `PENDING`, `ACCEPTED`, `REJECTED`.
- `submittedAt` (DateTime, Default: `now()`, Indexed)
- `reviewedAt` (DateTime, Optional)
- `reviewedById` (String, Optional, Foreign Key $\rightarrow$ `AdminUser.id`)
- `rejectionReason` (String, Optional)
- `internalNotes` (String, Optional)
- `departmentsFormatted` (String, Optional) — display cache of chosen departments
- `createdAt` / `updatedAt` (DateTime)

#### 3. `ApplicationDepartmentChoice`
Relational bridge between an Application and the departments the candidate wishes to join.
- `id` (String, Primary Key, cuid)
- `applicationId` (String, Foreign Key $\rightarrow$ `Application.id`, Cascade Delete)
- `departmentId` (String, Foreign Key $\rightarrow$ `Department.id`, Cascade Delete)
- `createdAt` (DateTime)
- Constraints: `@@unique([applicationId, departmentId])` prevents duplicate choices.

#### 4. `Member`
Active, official club members who have been accepted into the organization.
- `id` (String, Primary Key, cuid)
- `memberId` (String, Unique, Indexed) — e.g. `NSC-2026-9607`
- `firstName` / `lastName` (String)
- `phone` / `email` (String, Indexed)
- `status` (String, Default: `"ACTIVE"`, Indexed)
  - Allowed values: `ACTIVE`, `INACTIVE`, `ALUMNI`, `SUSPENDED`.
- `joinedAt` (DateTime, Default: `now()`)
- `academicYear` (String, Default: `"2026 / 2027"`, Indexed)
- `applicationId` (String, Unique, Optional, Foreign Key $\rightarrow$ `Application.id`)
- `createdAt` / `updatedAt` (DateTime)

#### 5. `Department`
The 6 core operational branches of the Natural Sciences Club.
- `id` (String, Primary Key, cuid)
- `name` (String, Unique) — e.g. `"Peda"`, `"Event"`, `"Montage"`, `"Design"`, `"Sport"`, `"Relation Intern et Extern"`
- `slug` (String, Unique, Indexed) — e.g. `"peda"`, `"relation-intern-extern"`
- `description` (String, Optional)
- `headMemberId` (String, Optional, Foreign Key $\rightarrow$ `Member.id`)
- `createdAt` / `updatedAt` (DateTime)

#### 6. `DepartmentMembership`
Relational assignment of a Member to one or multiple departments.
- `id` (String, Primary Key, cuid)
- `memberId` (String, Foreign Key $\rightarrow$ `Member.id`, Cascade Delete)
- `departmentId` (String, Foreign Key $\rightarrow$ `Department.id`, Cascade Delete)
- `assignedAt` (DateTime, Default: `now()`)
- Constraints: `@@unique([memberId, departmentId])` strictly prevents assigning the same member twice to one department.

#### 7. `AttendanceEvent`
Official meetings, general assemblies, workshops, or exhibitions.
- `id` (String, Primary Key, cuid)
- `title` (String)
- `description` (String, Optional)
- `eventDate` (DateTime, Indexed)
- `departmentId` (String, Optional, Foreign Key $\rightarrow$ `Department.id`)
- `createdById` (String, Optional, Foreign Key $\rightarrow$ `AdminUser.id`)
- `createdAt` (DateTime)

#### 8. `AttendanceRecord`
Individual member presence status for a given attendance event.
- `id` (String, Primary Key, cuid)
- `eventId` (String, Foreign Key $\rightarrow$ `AttendanceEvent.id`, Cascade Delete)
- `memberId` (String, Foreign Key $\rightarrow$ `Member.id`, Cascade Delete)
- `status` (String, Default: `"PRESENT"`, Indexed)
  - Allowed values: `PRESENT`, `ABSENT`, `EXCUSED`.
- `notes` (String, Optional)
- `recordedAt` (DateTime)
- Constraints: `@@unique([eventId, memberId])` prevents double-logging attendance for the same member at the same event.

#### 9. `AuditLog`
Immutable administrative audit trail recording all privileged actions.
- `id` (String, Primary Key, cuid)
- `actorId` (String, Optional, Foreign Key $\rightarrow$ `AdminUser.id`)
- `action` (String, Indexed) — e.g. `"APPLICATION_ACCEPTED"`, `"MEMBER_DELETED"`
- `entityType` (String, Indexed) — e.g. `"Application"`, `"Member"`
- `entityId` (String, Optional, Indexed)
- `details` (String, Optional) — JSON metadata describing changes
- `createdAt` (DateTime, Indexed)

---

## 4. SQLite Enum Compatibility & Codebase Types

Prisma's SQLite connector does not support native SQL `ENUM` constructs. Attempting to declare `enum Status { ... }` in `schema.prisma` causes a schema validation failure. 

To ensure strict type safety, all statuses and roles are stored as `String` in SQLite and enforced via TypeScript runtime objects, type guards, and constants in [lib/constants/db.ts](file:///c:/Users/MED%20HIGH%20TECH/Documents/local/lib/constants/db.ts):

```typescript
import { AdminRole, ApplicationStatus, MemberStatus, AttendanceStatus } from "@/lib/constants/db";

// Example Usage in API handlers:
if (!isValidAdminRole(inputRole)) {
  throw new Error("Invalid admin role specified.");
}
```

---

## 5. Environment Variables & Path Resolution

Prisma resolves relative SQLite URLs relative to the `prisma/` directory:

| Environment | Variable Value | Effective Resolved File |
| :--- | :--- | :--- |
| **Local Development** | `DATABASE_URL="file:./dev.db"` | `<projectRoot>/prisma/dev.db` |
| **Production VPS (Dedicated Path)** | `DATABASE_URL="file:/var/data/nsc/production.db"` | `/var/data/nsc/production.db` |

The [.env.example](file:///c:/Users/MED%20HIGH%20TECH/Documents/local/.env.example) file includes the default local development string:
```env
# Database Configuration (SQLite via Prisma)
DATABASE_URL="file:./dev.db"
```

> [!IMPORTANT]
> Never commit `.env`, `.env.local`, or database files to Git. Verify that [.gitignore](file:///c:/Users/MED%20HIGH%20TECH/Documents/local/.gitignore) contains `*.db`, `*.db-journal`, `*.db-wal`, `*.db-shm`, and `prisma/*.db*`.

---

## 6. Migration & Seeding Procedures

### 6.1 Creating & Applying Migrations
To generate and apply migrations in development:
```bash
npx prisma migrate dev --name <migration_name>
```

To apply migrations in production:
```bash
npx prisma migrate deploy
```

### 6.2 Seeding the Six NSC Departments
The seed script in [prisma/seed.ts](file:///c:/Users/MED%20HIGH%20TECH/Documents/local/prisma/seed.ts) uses `prisma.department.upsert` keyed on the department `slug`. It can be run repeatedly without duplicating or corrupting data:

```bash
npm run db:seed
# or directly:
npx prisma db seed
```

Departments seeded:
1. **Peda** (`peda`)
2. **Event** (`event`)
3. **Montage** (`montage`)
4. **Design** (`design`)
5. **Sport** (`sport`)
6. **Relation Intern et Extern** (`relation-intern-extern`)

> [!NOTE]
> The seed script strictly avoids creating administrator accounts. Administrator credentials must never be hardcoded into seed scripts and will be provisioned through a dedicated onboarding flow in Phase 3.

---

## 7. Local Development Guide

1. **Install Dependencies**:
   ```bash
   npm install
   ```
2. **Ensure Environment Variables**:
   Copy `.env.example` to `.env` if not present:
   ```bash
   DATABASE_URL="file:./dev.db"
   ```
3. **Run Migrations & Seed**:
   ```bash
   npm run db:migrate
   npm run db:seed
   ```
4. **Inspect Database Visualizer (Prisma Studio)**:
   ```bash
   npm run db:studio
   # Opens interactive web GUI at http://localhost:5555
   ```
5. **Run Database Test Suite**:
   ```bash
   npx tsx scripts/test_db_foundation.ts
   ```

---

## 8. Future VPS Storage & Production Considerations

While this phase is strictly local development, the foundation was engineered for future deployment to a Node.js VPS (e.g. Ubuntu LTS on DigitalOcean, Hetzner, Linode, or AWS EC2).

### 8.1 Persistent Storage Mandate
- **Ephemeral Storage Hazard**: Standard serverless platforms (e.g., standard Vercel lambdas, AWS Lambda without EFS, Render free tier) utilize ephemeral containers. Any SQLite file written inside a serverless container will be wiped upon instance restart or scale-to-zero.
- **Production Storage Requirement**: In production, the SQLite database **must** reside on a persistent host filesystem (e.g. `/var/data/nsc/production.db` or a persistent Docker volume mounted to the host).

### 8.2 Database Backups & Disaster Recovery
SQLite operates as a single file on disk, making backups straightforward provided atomic read locks are respected:
1. **Online Atomic Backup**: Use SQLite's online backup API via shell:
   ```bash
   sqlite3 /var/data/nsc/production.db ".backup '/var/backups/nsc/backup-$(date +%Y%m%d%H%M).db'"
   ```
2. **Automated Cron Cadence**: Run daily off-site snapshots (e.g., uploading the encrypted `.db` backup to an S3/B2 bucket).
3. **Restoration Procedure**: To restore:
   - Stop the Node.js application process (`pm2 stop nsc`).
   - Copy the backup file to `/var/data/nsc/production.db`.
   - Run `npx prisma migrate deploy` to ensure any newer migrations are synced.
   - Restart the application (`pm2 start nsc`).

---

## 9. Known Architectural Limitations

1. **Single-Writer Concurrency**: SQLite locks the database file during write transactions. For the scale of a university club (tens to hundreds of submissions per day, single-digit concurrent admins), SQLite with Write-Ahead Logging (WAL) handles throughput effortlessly. It is not suitable for distributed multi-region horizontal scaling without Turso / LibSQL.
2. **Application-Layer Enum Enforcement**: Database-level `CHECK` constraints are not automatically generated by Prisma for SQLite string enums; validation is strictly enforced in TypeScript before writes occur.
3. **No Direct Google Sheets Dependency**: Per confirmed architectural directives, Google Sheets integration is permanently excluded from the core database architecture. The local SQLite database serves as the authoritative source of truth.
