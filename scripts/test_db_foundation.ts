import { prisma } from "../lib/prisma";
import {
  AdminRole,
  ApplicationStatus,
  MemberStatus,
  AttendanceStatus,
} from "../lib/constants/db";

async function runTests() {
  console.log("🧪 Starting NSC Database Foundation Test Suite...\n");

  let passedTests = 0;
  let totalTests = 0;

  function assert(condition: boolean, testName: string) {
    totalTests++;
    if (condition) {
      console.log(` ✅ PASS: ${testName}`);
      passedTests++;
    } else {
      console.error(` ❌ FAIL: ${testName}`);
      throw new Error(`Test failed: ${testName}`);
    }
  }

  try {
    // 1. Connection Test & Baseline Counting
    await prisma.$connect();
    assert(true, "Database connection established via Prisma singleton");
    const baselineApps = await prisma.application.count();

    // 2. Department Verification Test
    const departments = await prisma.department.findMany({
      orderBy: { name: "asc" },
    });
    assert(departments.length === 6, "All 6 NSC departments exist in database");

    const expectedDepts = [
      "Design",
      "Event",
      "Montage",
      "Peda",
      "Relation Intern et Extern",
      "Sport",
    ];
    const deptNames = departments.map((d) => d.name);
    assert(
      JSON.stringify(deptNames) === JSON.stringify(expectedDepts),
      "Department names match expected NSC taxonomy exactly"
    );

    // 3. AdminUser CRUD & Enum Compatibility Test
    const testAdmin = await prisma.adminUser.create({
      data: {
        name: "Test Executive",
        email: "test.admin@nsc-test-sandbox.org",
        passwordHash: "$2b$10$invalidsandboxhashforunittestingonly",
        role: AdminRole.EXECUTIVE_ADMIN,
        isActive: true,
      },
    });
    assert(!!testAdmin.id, "AdminUser created with cuid ID");
    assert(
      testAdmin.role === AdminRole.EXECUTIVE_ADMIN,
      "AdminUser role stored and matched correctly"
    );

    // AdminUser uniqueness check
    let duplicateAdminFailed = false;
    try {
      await prisma.adminUser.create({
        data: {
          name: "Duplicate Executive",
          email: "test.admin@nsc-test-sandbox.org",
          passwordHash: "hash",
          role: AdminRole.SECRETARY,
        },
      });
    } catch {
      duplicateAdminFailed = true;
    }
    assert(duplicateAdminFailed, "AdminUser unique email constraint strictly enforced");

    // 4. Application & Department Choice Relational Test
    const pedaDept = departments.find((d) => d.slug === "peda")!;
    const eventDept = departments.find((d) => d.slug === "event")!;

    const testApp = await prisma.application.create({
      data: {
        applicationId: "NSC-TEST-APP-001",
        firstName: "TestCandidate",
        lastName: "Alpha",
        phone: "+213550000000",
        email: "candidate@nsc-test-sandbox.org",
        status: ApplicationStatus.PENDING,
        departmentsFormatted: "Peda, Event",
        departmentChoices: {
          create: [
            { departmentId: pedaDept.id },
            { departmentId: eventDept.id },
          ],
        },
      },
      include: {
        departmentChoices: {
          include: { department: true },
        },
      },
    });
    assert(testApp.departmentChoices.length === 2, "Application created with 2 relational department choices");

    // Application uniqueness check
    let duplicateAppFailed = false;
    try {
      await prisma.application.create({
        data: {
          applicationId: "NSC-TEST-APP-001",
          firstName: "Duplicate",
          lastName: "Candidate",
          phone: "+213550000001",
          email: "candidate2@nsc-test-sandbox.org",
        },
      });
    } catch {
      duplicateAppFailed = true;
    }
    assert(duplicateAppFailed, "Application unique applicationId constraint enforced");

    // 5. Member & DepartmentMembership Relational Test
    const testMember = await prisma.member.create({
      data: {
        memberId: "NSC-TEST-MEM-001",
        firstName: "TestMember",
        lastName: "Beta",
        phone: "+213550000002",
        email: "member@nsc-test-sandbox.org",
        status: MemberStatus.ACTIVE,
        academicYear: "2026 / 2027",
        applicationId: testApp.id,
        departmentMemberships: {
          create: [
            { departmentId: pedaDept.id },
          ],
        },
      },
      include: {
        departmentMemberships: {
          include: { department: true },
        },
      },
    });
    assert(testMember.departmentMemberships.length === 1, "Member created with relational DepartmentMembership");

    // Prevent duplicate member-department relationship test
    let duplicateMembershipFailed = false;
    try {
      await prisma.departmentMembership.create({
        data: {
          memberId: testMember.id,
          departmentId: pedaDept.id,
        },
      });
    } catch {
      duplicateMembershipFailed = true;
    }
    assert(
      duplicateMembershipFailed,
      "Duplicate member-department relationship prevented by compound unique constraint"
    );

    // 6. AttendanceEvent & AttendanceRecord Test
    const testEvent = await prisma.attendanceEvent.create({
      data: {
        title: "Test General Assembly",
        description: "Sandbox verification meeting",
        eventDate: new Date("2026-12-01T14:00:00Z"),
        departmentId: pedaDept.id,
        createdById: testAdmin.id,
      },
    });
    assert(!!testEvent.id, "AttendanceEvent created successfully");

    const testAttendance = await prisma.attendanceRecord.create({
      data: {
        eventId: testEvent.id,
        memberId: testMember.id,
        status: AttendanceStatus.PRESENT,
        notes: "On-time arrival",
      },
    });
    assert(
      testAttendance.status === AttendanceStatus.PRESENT,
      "AttendanceRecord created with PRESENT status"
    );

    // Prevent duplicate attendance record for same member and event
    let duplicateAttendanceFailed = false;
    try {
      await prisma.attendanceRecord.create({
        data: {
          eventId: testEvent.id,
          memberId: testMember.id,
          status: AttendanceStatus.ABSENT,
        },
      });
    } catch {
      duplicateAttendanceFailed = true;
    }
    assert(
      duplicateAttendanceFailed,
      "Duplicate attendance record for same event and member prevented by unique constraint"
    );

    // 7. AuditLog Test
    const testAudit = await prisma.auditLog.create({
      data: {
        actorId: testAdmin.id,
        action: "TEST_VERIFICATION",
        entityType: "Member",
        entityId: testMember.id,
        details: JSON.stringify({ reason: "Automated Phase 1 verification" }),
      },
    });
    assert(!!testAudit.id, "AuditLog recorded successfully with actor relation");

    // 8. Clean up all sandbox test records
    console.log("\n🧹 Cleaning up test sandbox records...");
    await prisma.auditLog.delete({ where: { id: testAudit.id } });
    await prisma.attendanceRecord.delete({ where: { id: testAttendance.id } });
    await prisma.attendanceEvent.delete({ where: { id: testEvent.id } });
    await prisma.member.delete({ where: { id: testMember.id } });
    await prisma.application.delete({ where: { id: testApp.id } });
    await prisma.adminUser.delete({ where: { id: testAdmin.id } });

    // Verify cleanup
    const remainingAdmins = await prisma.adminUser.count();
    const remainingMembers = await prisma.member.count();
    const remainingApps = await prisma.application.count();
    const remainingDepts = await prisma.department.count();

    assert(remainingAdmins === 0, "No admin accounts remain in database (strictly zero admin accounts seeded)");
    assert(remainingMembers === 0, "No members remain in database");
    assert(remainingApps === baselineApps, `Application count returns exactly to baseline (${baselineApps})`);
    assert(remainingDepts === 6, "Primacy of 6 departments preserved post-cleanup");

    console.log(`\n🎉 All ${passedTests}/${totalTests} tests passed successfully!\n`);
  } catch (error) {
    console.error("❌ Test suite encountered an error:", error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

runTests();
