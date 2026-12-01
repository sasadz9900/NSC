import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { normalizeAlgerianPhone } from "../lib/utils/phone";

const prisma = new PrismaClient();

const JSON_SOURCE_PATH = path.join(process.cwd(), "data", "membership_submissions.json");
const EXPECTED_CHECKSUM = "14c45ee1deece17b8450803284d2d45778acb327b7cec3bf6c5100122ae5dde3";
const LOCK_FILE_PATH = path.join(process.cwd(), "prisma", ".migration.lock");

// Anonymized internal review notes for legacy duplicate phone groups (keyed by SHA-256 of canonical E.164 phone)
const REPEATED_PHONE_GROUP_HASHES: Record<string, string> = {
  e34b3bf873e9193bc323baa63e0c29bc44c7f07f182a8997ec2914665c3dbd70:
    "Legacy import: repeated normalized phone group G1. Manual verification required.",
  "6112d23657fdd7378cfafda684e37618bd6d2f62aa50a29722f2b597551e1028":
    "Legacy import: repeated normalized phone group G2. Manual verification required.",
};

function hashCanonicalPhone(canonicalPhone: string): string {
  return crypto.createHash("sha256").update(canonicalPhone).digest("hex");
}

interface LegacySubmission {
  id: string;
  timestamp: string;
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  departments: string[];
  departmentsFormatted: string;
  ip?: string;
}

async function runMigration() {
  console.log("🚀 Starting NSC Legacy Data Migration (Phase 1.4)...\n");

  // 1. Process Concurrency Guard (Lockfile)
  if (fs.existsSync(LOCK_FILE_PATH)) {
    throw new Error(
      `Migration locked by ${LOCK_FILE_PATH}. Another migration runner is in progress or a previous run halted abruptly.`
    );
  }
  fs.writeFileSync(LOCK_FILE_PATH, JSON.stringify({ pid: process.pid, startedAt: new Date().toISOString() }), "utf-8");

  try {
    // 2. Pre-flight Source Verification
    if (!fs.existsSync(JSON_SOURCE_PATH)) {
      throw new Error(`Source JSON file not found at ${JSON_SOURCE_PATH}`);
    }

    const rawBuffer = fs.readFileSync(JSON_SOURCE_PATH);
    const computedHash = crypto.createHash("sha256").update(rawBuffer).digest("hex");
    if (computedHash !== EXPECTED_CHECKSUM) {
      throw new Error(
        `Source checksum mismatch! Expected: ${EXPECTED_CHECKSUM}, Computed: ${computedHash}. Halting migration.`
      );
    }

    const records: LegacySubmission[] = JSON.parse(rawBuffer.toString("utf-8"));
    if (records.length !== 20) {
      throw new Error(`Expected exactly 20 records, found ${records.length}. Halting migration.`);
    }

    console.log(" ✅ Source integrity verified: 20 records, SHA-256 matches expected checksum.");

    // 3. Resolve Database Departments Mapping
    const seededDepartments = await prisma.department.findMany();
    if (seededDepartments.length !== 6) {
      throw new Error(
        `Expected 6 seeded departments in SQLite, found ${seededDepartments.length}. Run npm run db:seed first.`
      );
    }

    const deptMap: Record<string, string> = {};
    for (const dept of seededDepartments) {
      deptMap[dept.name] = dept.id;
    }

    const requiredDepts = ["Peda", "Event", "Montage", "Design", "Sport", "Relation Intern et Extern"];
    for (const reqDept of requiredDepts) {
      if (!deptMap[reqDept]) {
        throw new Error(`Missing expected department mapping for: ${reqDept}`);
      }
    }

    console.log(" ✅ All 6 official NSC departments mapped successfully.");

    // 4. Execute Transactional Migration
    console.log("\n📦 Ingesting records within atomic database transaction...");

    const summary = await prisma.$transaction(async (tx) => {
      let createdAppsCount = 0;
      let existingAppsCount = 0;
      let createdChoicesCount = 0;

      for (let i = 0; i < records.length; i++) {
        const item = records[i];

        // Normalization
        const canonicalPhone = normalizeAlgerianPhone(item.phone);
        if (!canonicalPhone) {
          throw new Error(`Legacy record ${item.id} has invalid phone format that cannot be normalized.`);
        }
        const canonicalEmail = item.email.trim().toLowerCase();
        const trimmedFirstName = item.firstName.trim();
        const trimmedLastName = item.lastName.trim();
        const submittedDate = new Date(item.timestamp);
        if (isNaN(submittedDate.getTime())) {
          throw new Error(`Legacy record ${item.id} has unparseable timestamp: ${item.timestamp}`);
        }

        // Determine review notes for repeated phone groups
        const reviewNote = REPEATED_PHONE_GROUP_HASHES[hashCanonicalPhone(canonicalPhone)] ?? null;

        // Idempotent Parent Lookup
        let app = await tx.application.findUnique({
          where: { applicationId: item.id },
        });

        if (!app) {
          app = await tx.application.create({
            data: {
              applicationId: item.id,
              firstName: trimmedFirstName,
              lastName: trimmedLastName,
              phone: canonicalPhone,
              email: canonicalEmail,
              status: "PENDING",
              submittedAt: submittedDate,
              departmentsFormatted: item.departmentsFormatted,
              internalNotes: reviewNote,
            },
          });
          createdAppsCount++;
        } else {
          // Idempotency Safety Check: Verify existing record matches source fields
          if (
            app.firstName !== trimmedFirstName ||
            app.lastName !== trimmedLastName ||
            app.phone !== canonicalPhone ||
            app.email !== canonicalEmail
          ) {
            throw new Error(
              `Conflict detected for existing application ID ${item.id}. Database record differs from source JSON.`
            );
          }
          existingAppsCount++;
        }

        // Child Records: ApplicationDepartmentChoice
        const expectedDeptIds = item.departments.map((dName) => {
          const dId = deptMap[dName];
          if (!dId) throw new Error(`Unknown department name '${dName}' in submission ${item.id}`);
          return dId;
        });

        const existingChoices = await tx.applicationDepartmentChoice.findMany({
          where: { applicationId: app.id },
          select: { departmentId: true },
        });
        const existingDeptIdSet = new Set(existingChoices.map((c) => c.departmentId));

        // Detect unexpected extra choices
        const unexpectedExtra = existingChoices.filter((c) => !expectedDeptIds.includes(c.departmentId));
        if (unexpectedExtra.length > 0) {
          throw new Error(`Application ${item.id} has unexpected extra department choices already stored.`);
        }

        // Insert missing choices
        const missingDeptIds = expectedDeptIds.filter((id) => !existingDeptIdSet.has(id));
        for (const deptId of missingDeptIds) {
          await tx.applicationDepartmentChoice.create({
            data: {
              applicationId: app.id,
              departmentId: deptId,
            },
          });
          createdChoicesCount++;
        }
      }

      return { createdAppsCount, existingAppsCount, createdChoicesCount };
    });

    console.log(` ✅ Transaction committed successfully:`);
    console.log(`    - New Applications Created: ${summary.createdAppsCount}`);
    console.log(`    - Existing Applications Preserved: ${summary.existingAppsCount}`);
    console.log(`    - Department Choices Inserted: ${summary.createdChoicesCount}`);

    // 5. Post-Flight Verification Invariants
    console.log("\n🔍 Running Post-Flight Invariant Verifications...");

    const totalApplications = await prisma.application.count();
    const totalChoices = await prisma.applicationDepartmentChoice.count();
    const totalMembers = await prisma.member.count();
    const totalAdmins = await prisma.adminUser.count();

    if (totalApplications !== 20) {
      throw new Error(`Invariant failed: expected 20 applications, found ${totalApplications}`);
    }
    if (totalChoices !== 63) {
      throw new Error(`Invariant failed: expected 63 department choices, found ${totalChoices}`);
    }
    if (totalMembers !== 0) {
      throw new Error(`Invariant failed: expected 0 members, found ${totalMembers}`);
    }
    if (totalAdmins !== 0) {
      throw new Error(`Invariant failed: expected 0 admin users, found ${totalAdmins}`);
    }

    console.log(" ✅ Entity counts match exact expectations: 20 Apps, 63 Choices, 0 Members, 0 Admins.");

    // ID-Set Reconciliation
    const dbApps = await prisma.application.findMany({ select: { applicationId: true } });
    const dbIdSet = new Set(dbApps.map((a) => a.applicationId));
    const sourceIdSet = new Set(records.map((r) => r.id));

    const missingIds = records.filter((r) => !dbIdSet.has(r.id)).map((r) => r.id);
    const extraIds = dbApps.filter((a) => !sourceIdSet.has(a.applicationId)).map((a) => a.applicationId);

    if (missingIds.length > 0 || extraIds.length > 0) {
      throw new Error(
        `ID-Set Reconciliation failed! Missing IDs: ${missingIds.length}, Extra IDs: ${extraIds.length}`
      );
    }
    console.log(" ✅ ID-Set Reconciliation: 100% exact 1:1 match across all 20 submission IDs.");

    // Department Frequency Verification
    const deptCounts = await prisma.department.findMany({
      select: {
        name: true,
        _count: {
          select: { applicationChoices: true },
        },
      },
    });

    const expectedFreq: Record<string, number> = {
      Peda: 20,
      Design: 17,
      Montage: 11,
      Event: 7,
      Sport: 6,
      "Relation Intern et Extern": 2,
    };

    for (const d of deptCounts) {
      const expected = expectedFreq[d.name];
      const actual = d._count.applicationChoices;
      if (actual !== expected) {
        throw new Error(`Frequency mismatch for ${d.name}: expected ${expected}, found ${actual}`);
      }
      console.log(`    - Department [${d.name}]: ${actual}/${expected} choices verified.`);
    }

    // Verify Review Notes and PII Protection
    const pendingWithNotes = await prisma.application.findMany({
      where: { internalNotes: { not: null } },
      select: { applicationId: true, internalNotes: true },
    });
    if (pendingWithNotes.length !== 18) {
      throw new Error(
        `Expected exactly 18 applications with internal review notes, found ${pendingWithNotes.length}`
      );
    }

    for (const p of pendingWithNotes) {
      const note = p.internalNotes || "";
      // Ensure no raw phone numbers exist in review notes
      if (/\+213\d+/.test(note) || /0[567]\d+/.test(note)) {
        throw new Error(`Security violation: internalNotes on ${p.applicationId} contains raw phone digits!`);
      }
    }
    console.log(" ✅ Review notes verified: 18 repeated-phone records flagged with neutral group notes (G1/G2).");

    // Verify original JSON remains intact
    const postCheckBuffer = fs.readFileSync(JSON_SOURCE_PATH);
    const postCheckHash = crypto.createHash("sha256").update(postCheckBuffer).digest("hex");
    if (postCheckHash !== EXPECTED_CHECKSUM || postCheckBuffer.length !== rawBuffer.length) {
      throw new Error("CRITICAL: Source JSON file was modified during migration!");
    }
    console.log(" ✅ Source JSON file verified byte-for-byte untouched.");

    console.log("\n🎉 Phase 1.4 Migration Runner completed with 100% verification success!\n");
  } finally {
    // Release Concurrency Lock
    if (fs.existsSync(LOCK_FILE_PATH)) {
      fs.unlinkSync(LOCK_FILE_PATH);
    }
    await prisma.$disconnect();
  }
}

runMigration().catch((err) => {
  console.error("\n❌ MIGRATION FAILED:", err);
  process.exit(1);
});
