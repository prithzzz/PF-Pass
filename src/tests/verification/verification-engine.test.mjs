import assert from "node:assert/strict";
import path from "node:path";
import { describe, it } from "node:test";
import { createJiti } from "jiti";

const projectRoot = process.cwd();
const jiti = createJiti(path.join(projectRoot, "package.json"), {
  alias: {
    "@": path.join(projectRoot, "src"),
  },
});

const { verifyDocuments } = jiti(
  "./src/lib/verification/verification-engine.ts",
);
const { POST } = jiti("./src/app/api/check/route.ts");
const {
  SYNTHETIC_ACCOUNT_A,
  SYNTHETIC_ACCOUNT_B,
  ambiguousNameDocs,
  duplicateDocs,
  exitBeforeJoiningDocs,
  invalidFormatDocs,
  matchingDocs,
  mismatchedBankAccountDocs,
  mismatchedDobDocs,
  mismatchedFatherNameDocs,
  mismatchedIfscDocs,
  mismatchedNameDocs,
  missingFieldsDocs,
  partialOrFailedDocs,
} = jiti("./src/tests/verification/mock-docs.ts");

const EXPECTED_CHECK_ORDER = [
  "name",
  "dob",
  "fatherName",
  "exitDate",
  "bank",
];

function getFlag(result, checkName) {
  const flag = result.flags.find((item) => item.check === checkName);
  assert.ok(flag, `Expected flag "${checkName}" to exist`);
  return flag;
}

function makeCheckRequest(body, rawBody) {
  return new Request("http://localhost:3000/api/check", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: rawBody !== undefined ? rawBody : JSON.stringify(body),
  });
}

describe("verifyDocuments (Module B engine)", () => {
  it("returns green flags in fixed order when all synthetic values match", () => {
    const result = verifyDocuments(matchingDocs);

    assert.deepEqual(
      result.flags.map((flag) => flag.check),
      EXPECTED_CHECK_ORDER,
    );

    for (const flag of result.flags) {
      assert.equal(flag.level, "green", `Expected ${flag.check} to be green`);
      assert.equal(flag.explanation, null);
      assert.equal(flag.fix, null);
    }

    // Preserves original unnormalized display values for non-account fields
    assert.equal(getFlag(result, "name").values.pan, "  asha   test user ");
    assert.equal(getFlag(result, "bank").values.bank_ifsc, "fake0001234");
  });

  it("flags different names across documents as red", () => {
    const result = verifyDocuments(mismatchedNameDocs);
    const nameFlag = getFlag(result, "name");

    assert.equal(nameFlag.level, "red");
    assert.equal(nameFlag.values.pan, "Different Sample Person");
    assert.ok(nameFlag.evidence.includes("PAN"));
  });

  it("flags ambiguous initials/abbreviations in names as amber", () => {
    const result = verifyDocuments(ambiguousNameDocs);
    const nameFlag = getFlag(result, "name");

    assert.equal(nameFlag.level, "amber");
    assert.equal(nameFlag.values.pan, "Asha T. User");
  });

  it("flags different DOB values as red", () => {
    const result = verifyDocuments(mismatchedDobDocs);
    const dobFlag = getFlag(result, "dob");

    assert.equal(dobFlag.level, "red");
    assert.equal(dobFlag.values.aadhaar, "1995-04-20");
    assert.equal(dobFlag.values.pan, "1995-05-20");
    assert.equal("bank" in dobFlag.values, false);
  });

  it("flags different father's names as red", () => {
    const result = verifyDocuments(mismatchedFatherNameDocs);
    const fatherFlag = getFlag(result, "fatherName");

    assert.equal(fatherFlag.level, "red");
    assert.equal(fatherFlag.values.uan, "Other Test Guardian");
    assert.equal("bank" in fatherFlag.values, false);
  });

  it("flags exit date earlier than joining date as red", () => {
    const result = verifyDocuments(exitBeforeJoiningDocs);
    const exitFlag = getFlag(result, "exitDate");

    assert.equal(exitFlag.level, "red");
    assert.equal(exitFlag.values.uan_doj, "2024-06-01");
    assert.equal(exitFlag.values.uan_doe, "2024-01-15");
  });

  it("flags valid exit date as amber when joining date is missing or invalid", () => {
    const missingDojResult = verifyDocuments([
      { ...matchingDocs[3], doj: null, doe: "2024-06-30" },
    ]);
    assert.equal(getFlag(missingDojResult, "exitDate").level, "amber");

    const invalidDojResult = verifyDocuments([
      { ...matchingDocs[3], doj: "10-01-2020", doe: "2024-06-30" },
    ]);
    assert.equal(getFlag(invalidDojResult, "exitDate").level, "amber");
  });

  it("allows exit date equal to joining date as green", () => {
    const sameDayResult = verifyDocuments([
      { ...matchingDocs[3], doj: "2024-06-30", doe: "2024-06-30" },
    ]);
    assert.equal(getFlag(sameDayResult, "exitDate").level, "green");
  });

  it("flags different bank account numbers as red and masks values", () => {
    const result = verifyDocuments(mismatchedBankAccountDocs);
    const bankFlag = getFlag(result, "bank");

    assert.equal(bankFlag.level, "red");
    assert.equal(bankFlag.values.bank_account, "XXXXXXXX4321");
    assert.match(bankFlag.values.uan_account, /^X+5678$/);
  });

  it("flags different IFSC values as red", () => {
    const result = verifyDocuments(mismatchedIfscDocs);
    const bankFlag = getFlag(result, "bank");

    assert.equal(bankFlag.level, "red");
    assert.equal(bankFlag.values.bank_ifsc, "TEST0009999");
    assert.equal(bankFlag.values.uan_ifsc, "FAKE0001234");
  });

  it("flags missing and blank fields as amber", () => {
    const result = verifyDocuments(missingFieldsDocs);

    assert.equal(getFlag(result, "name").level, "amber");
    assert.equal(getFlag(result, "dob").level, "amber");
    assert.equal(getFlag(result, "fatherName").level, "amber");
    assert.equal(getFlag(result, "exitDate").level, "amber");
    assert.equal(getFlag(result, "bank").level, "amber");
  });

  it("flags invalid date and IFSC formats as amber", () => {
    const result = verifyDocuments(invalidFormatDocs);

    assert.equal(getFlag(result, "dob").level, "amber");
    assert.equal(getFlag(result, "exitDate").level, "amber");
    assert.equal(getFlag(result, "bank").level, "amber");
  });

  it("flags partial or failed extraction as amber", () => {
    const result = verifyDocuments(partialOrFailedDocs);

    for (const flag of result.flags) {
      assert.equal(flag.level, "amber", `Expected ${flag.check} to be amber`);
    }
  });

  it("flags duplicate documents safely as amber without overwriting values", () => {
    const result = verifyDocuments(duplicateDocs);

    assert.equal(getFlag(result, "name").level, "amber");
    assert.equal(getFlag(result, "dob").level, "amber");
    assert.equal(getFlag(result, "fatherName").level, "amber");
    assert.equal(getFlag(result, "exitDate").level, "amber");
    assert.equal(getFlag(result, "bank").level, "amber");

    assert.ok("pan_2" in getFlag(result, "dob").values);
    assert.ok("uan_2_doe" in getFlag(result, "exitDate").values);
    assert.ok("bank_2_account" in getFlag(result, "bank").values);
  });

  it("never exposes raw bank account numbers in returned verification values", () => {
    const cases = [
      matchingDocs,
      mismatchedBankAccountDocs,
      mismatchedIfscDocs,
      missingFieldsDocs,
      partialOrFailedDocs,
      duplicateDocs,
    ];

    for (const docs of cases) {
      const serialized = JSON.stringify(verifyDocuments(docs));
      assert.equal(serialized.includes(SYNTHETIC_ACCOUNT_A), false);
      assert.equal(serialized.includes(SYNTHETIC_ACCOUNT_B), false);
      assert.equal(serialized.includes("12345678"), false);
      assert.equal(serialized.includes("87654321"), false);
    }
  });

  it("handles an empty docs array safely with amber flags", () => {
    const result = verifyDocuments([]);

    assert.deepEqual(
      result.flags.map((flag) => flag.check),
      EXPECTED_CHECK_ORDER,
    );

    for (const flag of result.flags) {
      assert.equal(flag.level, "amber", `Expected ${flag.check} to be amber`);
      assert.equal(flag.explanation, null);
      assert.equal(flag.fix, null);
    }
  });
});

describe("POST /api/check route handler", () => {
  it("returns 200 with 5 ordered verification flags and masked account numbers for valid input", async () => {
    const response = await POST(makeCheckRequest({ docs: matchingDocs }));
    const data = await response.json();
    const rawText = JSON.stringify(data);

    assert.equal(response.status, 200);
    assert.deepEqual(
      data.flags.map((flag) => flag.check),
      EXPECTED_CHECK_ORDER,
    );
    assert.equal(rawText.includes(SYNTHETIC_ACCOUNT_A), false);
    assert.equal(rawText.includes("12345678"), false);
  });

  it("returns 400 when docs field is missing", async () => {
    const response = await POST(makeCheckRequest({}));
    const data = await response.json();

    assert.equal(response.status, 400);
    assert.equal(typeof data.error, "string");
  });

  it("returns 400 when docs is an empty array", async () => {
    const response = await POST(makeCheckRequest({ docs: [] }));
    const data = await response.json();

    assert.equal(response.status, 400);
    assert.equal(typeof data.error, "string");
  });

  it("returns 400 for an invalid document type", async () => {
    const invalidDoc = {
      ...matchingDocs[0],
      type: "passport",
    };
    const response = await POST(makeCheckRequest({ docs: [invalidDoc] }));
    const data = await response.json();

    assert.equal(response.status, 400);
    assert.equal(typeof data.error, "string");
  });

  it("returns 400 for an invalid extractionStatus", async () => {
    const invalidDoc = {
      ...matchingDocs[0],
      extractionStatus: "pending",
    };
    const response = await POST(makeCheckRequest({ docs: [invalidDoc] }));
    const data = await response.json();

    assert.equal(response.status, 400);
    assert.equal(typeof data.error, "string");
  });

  it("returns 400 for invalid JSON", async () => {
    const response = await POST(makeCheckRequest(undefined, "{not-valid-json"));
    const data = await response.json();

    assert.equal(response.status, 400);
    assert.equal(typeof data.error, "string");
  });
});
