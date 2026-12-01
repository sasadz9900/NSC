import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { normalizeAlgerianPhone } from "@/lib/utils/phone";

export { normalizeAlgerianPhone };

const VALID_DEPARTMENTS = [
  "Peda",
  "Event",
  "Montage",
  "Design",
  "Sport",
  "Relation Intern et Extern",
];

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { firstName, lastName, phone, email, departments } = body;

    // 1. Validation: First Name
    if (!firstName || typeof firstName !== "string" || firstName.trim().length < 2) {
      return NextResponse.json(
        { success: false, error: "Please enter a valid first name (at least 2 characters)." },
        { status: 400 }
      );
    }

    // 2. Validation: Last Name
    if (!lastName || typeof lastName !== "string" || lastName.trim().length < 2) {
      return NextResponse.json(
        { success: false, error: "Please enter a valid last name (at least 2 characters)." },
        { status: 400 }
      );
    }

    // 3. Validation & Canonical Normalization: Phone
    const canonicalPhone = normalizeAlgerianPhone(phone);
    if (!canonicalPhone) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Please enter a valid Algerian phone number (e.g., 0550 12 34 56 or +213 550 12 34 56).",
        },
        { status: 400 }
      );
    }

    // 4. Validation: Email
    if (!email || typeof email !== "string") {
      return NextResponse.json(
        { success: false, error: "Please enter a valid email address." },
        { status: 400 }
      );
    }
    const cleanEmail = email.trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleanEmail)) {
      return NextResponse.json(
        { success: false, error: "Please enter a valid email address format (e.g., name@example.com)." },
        { status: 400 }
      );
    }

    // 5. Validation: Department Selection
    if (!Array.isArray(departments) || departments.length === 0) {
      return NextResponse.json(
        { success: false, error: "Please select at least one department." },
        { status: 400 }
      );
    }

    const filteredDepartments = departments.filter((d) =>
      typeof d === "string" && VALID_DEPARTMENTS.some((valid) => valid.toLowerCase() === d.toLowerCase())
    );

    if (filteredDepartments.length === 0) {
      return NextResponse.json(
        { success: false, error: "Please select valid NSC departments." },
        { status: 400 }
      );
    }

    // Resolve matching Department database records
    const departmentRecords = await prisma.department.findMany({
      where: {
        name: { in: filteredDepartments },
      },
    });

    if (departmentRecords.length === 0) {
      return NextResponse.json(
        { success: false, error: "Please select valid NSC departments." },
        { status: 400 }
      );
    }

    // 6. Check for duplicate submissions in SQLite database (by normalized email or canonical phone)
    const existingApp = await prisma.application.findFirst({
      where: {
        OR: [
          { email: cleanEmail },
          { phone: canonicalPhone },
        ],
      },
    });

    if (existingApp) {
      return NextResponse.json(
        {
          success: false,
          error:
            "An application with this email or phone number has already been submitted. We will contact you soon!",
        },
        { status: 409 }
      );
    }

    // 7. Atomic Application Creation in SQLite
    const applicationId = "NSC-" + Date.now().toString(36).toUpperCase();

    const newApplication = await prisma.$transaction(async (tx) => {
      const app = await tx.application.create({
        data: {
          applicationId,
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          phone: canonicalPhone,
          email: cleanEmail,
          status: "PENDING",
          departmentsFormatted: filteredDepartments.join(", "),
          departmentChoices: {
            create: departmentRecords.map((dept) => ({
              departmentId: dept.id,
            })),
          },
        },
      });

      return app;
    });

    return NextResponse.json(
      {
        success: true,
        message: "Welcome to Natural Sciences Club! Your application has been successfully submitted.",
        data: {
          id: newApplication.applicationId,
          firstName: newApplication.firstName,
          lastName: newApplication.lastName,
          departments: filteredDepartments,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("API error in /api/membership:", error);
    return NextResponse.json(
      { success: false, error: "An unexpected error occurred. Please try again." },
      { status: 500 }
    );
  }
}
