const { resolvePlaceholders } = require("./placeholders");

const temporaryMarker = / QA[0-9a-f]{16}$/;
const candidateNameLimit = 30;
const resumeFixtures = {
  valid: "documents/resume.pdf",
  unsupported: "documents/unsupported.svg"
};

const prerequisites = {
  jobTitle: "QA Task04A Recruitment Specialist",
  employee: { employeeId: "QAT04A01", firstName: "QA", lastName: "Task04A Manager" },
  vacancy: { name: "QA Full Vacancy Task04A", status: true, numOfPositions: 2,
    description: "QA recruitment vacancy", isPublished: false },
  candidate: { firstName: "QA", lastName: "Task04A Known", email: "qa.task04a.known@example.com" },
  status: "Application Initiated"
};

function requireRunId(runId) {
  if (!/^[0-9a-f]{16}$/.test(runId)) {
    throw new Error("Use a run ID of 16 lowercase hexadecimal characters.");
  }
}

function temporaryName(baseName, runId, maxLength = candidateNameLimit) {
  requireRunId(runId);
  const suffix = ` QA${runId}`;
  if (typeof baseName !== "string" || !baseName.trim() ||
      !Number.isSafeInteger(maxLength) || maxLength <= suffix.length) {
    throw new Error("A temporary name requires a base name and room for the run suffix.");
  }
  return baseName.slice(0, maxLength - suffix.length) + suffix;
}

function buildCandidateCase(row, runId, boundaryLength = candidateNameLimit) {
  requireRunId(runId);
  if (![candidateNameLimit, candidateNameLimit + 1].includes(boundaryLength)) {
    throw new Error("Use the verified first-name limit or one character over it.");
  }

  const settings = {
    TEST_VACANCY: prerequisites.vacancy.name,
    KNOWN_FIRST_NAME: prerequisites.candidate.firstName,
    KNOWN_LAST_NAME: prerequisites.candidate.lastName,
    KNOWN_EMAIL: prerequisites.candidate.email,
    KNOWN_STATUS: prerequisites.status,
    RUN_ID: runId,
    UNSUPPORTED_FILE: resumeFixtures.unsupported,
    BOUNDARY_NAME: "A".repeat(boundaryLength)
  };
  const [data] = resolvePlaceholders([row], settings);

  // Search and detail cases must keep the exact prerequisite values.
  if (["CAN-07", "CAN-08", "CAN-09", "CAN-10", "CAN-11"].includes(data.caseId)) {
    return data;
  }

  if (data.lastName) {
    data.lastName = temporaryName(data.lastName, runId);
  }
  for (const field of ["email", "updatedEmail"]) {
    if (data[field].endsWith("@example.com")) {
      data[field] = data[field].replace("@", `+${runId}@`);
    }
  }
  return data;
}

function findExact(records, identity) {
  const keys = Object.keys(identity);
  if (!keys.length) {
    throw new Error("An exact prerequisite lookup requires an identity.");
  }
  const matches = records.filter((record) => keys.every((key) => record[key] === identity[key]));
  if (matches.length > 1) {
    throw new Error("Multiple records match the prerequisite identity.");
  }
  return matches[0] ?? null;
}

function isTemporaryName(value) {
  return typeof value === "string" && temporaryMarker.test(value);
}

module.exports = {
  buildCandidateCase, findExact, isTemporaryName, prerequisites, resumeFixtures, temporaryName
};
