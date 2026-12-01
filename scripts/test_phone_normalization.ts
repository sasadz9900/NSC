import { normalizeAlgerianPhone } from "../lib/utils/phone";

async function runPhoneTests() {
  console.log("🧪 Starting Hardened Algerian Phone Normalization & Validation Test Suite...\n");

  let totalTests = 0;
  let passedTests = 0;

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

  // 1. Valid Algerian Phone Normalization Format Tests
  const equivalenceCases: [string, string][] = [
    ["0550 12 34 56", "+213550123456"],
    ["0550123456", "+213550123456"],
    ["0550-12-34-56", "+213550123456"],
    ["0550.12.34.56", "+213550123456"],
    ["(0550) 12 34 56", "+213550123456"],
    ["+213 550 12 34 56", "+213550123456"],
    ["+213550123456", "+213550123456"],
    ["00213 550 12 34 56", "+213550123456"],
    ["00213550123456", "+213550123456"],
    ["+213 (0) 550 12 34 56", "+213550123456"],
    ["550123456", "+213550123456"],
    ["0660 11 22 33", "+213660112233"],
    ["+213660112233", "+213660112233"],
    ["00213 660.11.22.33", "+213660112233"],
    ["0770-98-76-54", "+213770987654"],
    ["+213 770 98 76 54", "+213770987654"],
  ];

  for (const [input, expected] of equivalenceCases) {
    const canonical = normalizeAlgerianPhone(input);
    assert(
      canonical === expected,
      `Valid format [${input}] normalizes to [${expected}]`
    );
  }

  // 2. Alphabetic Characters & Malformed Punctuation Rejection Tests
  const rejectedCases = [
    ["abc0550123456", "Alphabetic prefix before valid digits"],
    ["055O123456", "Letter 'O' typo in digits"],
    ["0550123456xyz", "Alphabetic suffix after digits"],
    ["++213550123456", "Multiple plus signs"],
    ["0550+123456", "Misplaced plus sign in middle"],
    ["0550@123456", "Unsupported symbol '@'"],
    ["0550#123456", "Unsupported symbol '#'"],
    ["0550$123456", "Unsupported symbol '$'"],
    ["0550%123456", "Unsupported symbol '%'"],
    ["0550*123456", "Unsupported symbol '*'"],
    ["", "Empty string"],
    ["   ", "Whitespace only string"],
    ["0123456789", "Invalid operator prefix 01"],
    ["0213456789", "Fixed-line operator prefix 02"],
    ["0550 12 34", "Too short (8 digits)"],
    ["0550 12 34 56 78", "Too long (11 digits)"],
    ["+1234567890", "Foreign international prefix (+1)"],
    ["0033612345678", "Foreign international prefix (0033)"],
    ["+213440123456", "Invalid Algerian operator prefix (+2134)"],
  ];

  for (const [input, reason] of rejectedCases) {
    const canonical = normalizeAlgerianPhone(input);
    assert(
      canonical === null,
      `Invalid format [${input || "<empty>"}] (${reason}) correctly rejected`
    );
  }

  // 3. Cross-Format Duplicate Matching Tests
  const mockExistingCanonical = "+213660112233";
  assert(
    normalizeAlgerianPhone("0660 11 22 33") === mockExistingCanonical,
    "Local spaced format matches canonical duplicate"
  );
  assert(
    normalizeAlgerianPhone("00213660112233") === mockExistingCanonical,
    "International 00213 matches canonical duplicate"
  );
  assert(
    normalizeAlgerianPhone("0660.11.22.33") === mockExistingCanonical,
    "Dotted format matches canonical duplicate"
  );

  console.log(`\n🎉 All ${passedTests}/${totalTests} Hardened Phone Normalization tests passed!\n`);
}

runPhoneTests();
