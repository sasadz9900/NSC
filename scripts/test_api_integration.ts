import fs from "node:fs";
import path from "node:path";
import { NextRequest } from "next/server";
import { PrismaClient } from "@prisma/client";

// Isolated database path
const TEST_DB_PATH = path.join(process.cwd(), "prisma", "test_isolated_api.db");
const PROD_DB_PATH = path.join(process.cwd(), "prisma", "dev.db");

async function runApiIntegrationTests() {
  console.log("🧪 Starting Isolated API Integration Test Suite...\n");

  let totalTests = 0;
  let passedTests = 0;

  function assert(condition: boolean, testName: string) {
    totalTests++;
    if (condition) {
      console.log(` ✅ PASS: ${testName}`);
      passedTests++;
    } else {
      console.error(` ❌ FAIL: ${testName}`);
      throw new Error(`Integration test failed: ${testName}`);
    }
  }

  // 1. Prepare isolated test database copy from active database
  if (fs.existsSync(TEST_DB_PATH)) fs.unlinkSync(TEST_DB_PATH);
  fs.copyFileSync(PROD_DB_PATH, TEST_DB_PATH);

  // Configure isolated Prisma client
  const testPrisma = new PrismaClient({
    datasources: {
      db: {
        url: "file:./test_isolated_api.db",
      },
    },
  });

  try {
    // Dynamically import the POST handler
    // We set process.env.DATABASE_URL before importing so lib/prisma points to test db if instantiated
    process.env.DATABASE_URL = "file:./test_isolated_api.db";
    const { POST } = await import("../app/api/membership/route");

    function createMockRequest(body: Record<string, unknown>): NextRequest {
      return new NextRequest("http://localhost:3000/api/membership", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
    }

    // Baseline: Verify test database has 20 migrated applications
    const initialCount = await testPrisma.application.count();
    assert(initialCount === 20, "Isolated test database initialized with 20 base applications");

    // Test 1: Invalid email format
    const resInvalidEmail = await POST(
      createMockRequest({
        firstName: "Test",
        lastName: "Candidate",
        phone: "0559 11 22 33",
        email: "not-an-email",
        departments: ["Peda"],
      })
    );
    assert(resInvalidEmail.status === 400, "Invalid email rejected with HTTP 400");
    const jsonInvalidEmail = await resInvalidEmail.json();
    assert(jsonInvalidEmail.success === false, "Invalid email error payload has success: false");

    // Test 2: Invalid phone containing letters
    const resInvalidPhone = await POST(
      createMockRequest({
        firstName: "Test",
        lastName: "Candidate",
        phone: "abc0559112233",
        email: "valid.candidate@test.org",
        departments: ["Peda"],
      })
    );
    assert(resInvalidPhone.status === 400, "Phone containing letters rejected with HTTP 400");
    const jsonInvalidPhone = await resInvalidPhone.json();
    assert(jsonInvalidPhone.error.includes("valid Algerian phone number"), "Rejection message matches expected phone guidance");

    // Test 3: Invalid department selection
    const resInvalidDept = await POST(
      createMockRequest({
        firstName: "Test",
        lastName: "Candidate",
        phone: "0559 11 22 33",
        email: "valid.candidate@test.org",
        departments: ["NonExistentDept"],
      })
    );
    assert(resInvalidDept.status === 400, "Invalid department rejected with HTTP 400");

    // Test 4: Duplicate Email detection (against legacy migrated application)
    // Legacy record 1 had email 'amina.benali@test.com' or 'test@example.com'
    const legacyApp = await testPrisma.application.findFirst();
    assert(!!legacyApp, "Found legacy application for duplicate testing");

    const resDupEmail = await POST(
      createMockRequest({
        firstName: "Duplicate",
        lastName: "Applicant",
        phone: "0559 99 88 77", // unique phone
        email: legacyApp!.email.toUpperCase(), // Case insensitive test
        departments: ["Peda"],
      })
    );
    assert(resDupEmail.status === 409, "Duplicate email rejected with HTTP 409 Conflict");
    const jsonDupEmail = await resDupEmail.json();
    assert(jsonDupEmail.error.includes("already been submitted"), "Duplicate email message matches contract");

    // Test 5: Duplicate Phone detection (using varied local format matching canonical)
    // legacyApp.phone is e.g. "+213550123456"
    // format as "0550 12 34 56"
    const localFormatOfLegacyPhone = legacyApp!.phone.replace("+213", "0");
    const resDupPhone = await POST(
      createMockRequest({
        firstName: "Duplicate",
        lastName: "Applicant",
        phone: localFormatOfLegacyPhone,
        email: "brand.new.email@test.org",
        departments: ["Peda"],
      })
    );
    assert(resDupPhone.status === 409, "Duplicate phone rejected with HTTP 409 Conflict across format variants");

    // Test 6: Valid New Application & Relational Department Creation
    const resValid = await POST(
      createMockRequest({
        firstName: "Salim",
        lastName: "Haddad",
        phone: "0559 87 65 43",
        email: "salim.haddad@university.edu.dz",
        departments: ["Peda", "Montage"],
      })
    );
    assert(resValid.status === 201, "Valid application accepted with HTTP 201 Created");
    const jsonValid = await resValid.json();
    assert(jsonValid.success === true, "Response payload confirms success: true");
    assert(jsonValid.data.id.startsWith("NSC-"), "Response data includes generated NSC- application ID");
    assert(jsonValid.data.firstName === "Salim", "Response data returns trimmed first name");
    assert(jsonValid.data.departments.length === 2, "Response data returns array of selected departments");

    // Verify database record in test database
    const createdInDb = await testPrisma.application.findUnique({
      where: { applicationId: jsonValid.data.id },
      include: {
        departmentChoices: {
          include: { department: true },
        },
      },
    });
    assert(!!createdInDb, "Created application persisted in SQLite database");
    assert(createdInDb!.phone === "+213559876543", "Stored phone number canonicalized to +213 format");
    assert(createdInDb!.status === "PENDING", "New application initialized with PENDING status");
    assert(createdInDb!.departmentChoices.length === 2, "Exactly 2 relational ApplicationDepartmentChoice rows created");

    const deptNames = createdInDb!.departmentChoices.map((c) => c.department.name).sort();
    assert(JSON.stringify(deptNames) === JSON.stringify(["Montage", "Peda"]), "Relational department choices correctly linked to Peda and Montage");

    console.log(`\n🎉 All ${passedTests}/${totalTests} Isolated API Integration tests passed successfully!\n`);
  } finally {
    await testPrisma.$disconnect();
    // Allow Windows SQLite file handle to release before unlinking
    await new Promise((resolve) => setTimeout(resolve, 300));
    try {
      if (fs.existsSync(TEST_DB_PATH)) fs.unlinkSync(TEST_DB_PATH);
      const wal = TEST_DB_PATH + "-wal";
      const shm = TEST_DB_PATH + "-shm";
      if (fs.existsSync(wal)) fs.unlinkSync(wal);
      if (fs.existsSync(shm)) fs.unlinkSync(shm);
    } catch {
      // Ignore cleanup locks if OS hasn't closed file handle yet
    }
  }
}

runApiIntegrationTests().catch((err) => {
  console.error("❌ Integration tests failed:", err);
  process.exit(1);
});
