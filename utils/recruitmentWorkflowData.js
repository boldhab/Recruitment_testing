const { resolvePlaceholders } = require("./placeholders");
const { temporaryName } = require("./recruitmentData");

const outcomes = {
  "REC-01": "shortlisted",
  "REC-02": "interviewScheduled",
  "REC-03": "rejected",
  "REC-04": "interviewPassed",
  "REC-05": "interviewFailed",
  "REC-06": "transitionsVerified"
};

const textFields = [
  "firstName",
  "lastName",
  "email",
  "vacancy",
  "initialStatus",
  "actionLabel",
  "interviewTitle",
  "interviewer",
  "interviewTime",
  "notes",
  "expectedStatus"
];

function futureIsoDate(offsetDays, referenceDate = new Date()) {
  if (!Number.isSafeInteger(offsetDays) || offsetDays < 1) {
    throw new Error("Interview dateOffsetDays must be a positive integer.");
  }
  const target = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate() + offsetDays
  );
  const year = target.getFullYear();
  const month = String(target.getMonth() + 1).padStart(2, "0");
  const day = String(target.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function toApiInterviewTime(displayTime) {
  const match = /^\s*(0?[1-9]|1[0-2]):([0-5]\d)\s*(AM|PM)\s*$/i.exec(displayTime);
  if (!match) {
    throw new Error(`Invalid interviewTime format "${displayTime}". Expected hh:mm AM/PM.`);
  }
  let hour = Number(match[1]) % 12;
  if (match[3].toUpperCase() === "PM") {
    hour += 12;
  }
  return `${String(hour).padStart(2, "0")}:${match[2]}`;
}

function indexWorkflowCases(rows) {
  const cases = new Map();
  for (const row of rows) {
    const { caseId, expectedOutcome, dateOffsetDays } = row;
    if (!Object.hasOwn(outcomes, caseId) || cases.has(caseId)) {
      throw new Error("Recruitment workflow workbook contains an unexpected or duplicate case ID.");
    }
    const validText = textFields.every((field) => typeof row[field] === "string");
    const validOffset = dateOffsetDays === "" || (Number.isSafeInteger(dateOffsetDays) && dateOffsetDays >= 1);
    if (!validText || !validOffset || expectedOutcome !== outcomes[caseId]) {
      throw new Error(`Invalid workflow workbook fields or expected outcome for ${caseId}.`);
    }
    cases.set(caseId, row);
  }
  const missing = Object.keys(outcomes).filter((id) => !cases.has(id));
  if (missing.length) {
    throw new Error(`Recruitment workflow workbook is missing ${missing.join(", ")}.`);
  }
  return cases;
}

function buildWorkflowCase(row, known, runId, referenceDate = new Date()) {
  const { manager, vacancy } = known;
  const [data] = resolvePlaceholders([row], {
    TEST_VACANCY: vacancy.name,
    HIRING_MANAGER: [manager.firstName, manager.middleName, manager.lastName].filter(Boolean).join(" ")
  });

  data.lastName = temporaryName(data.lastName, runId);
  if (data.email.endsWith("@example.com")) {
    data.email = data.email.replace("@", `+${runId}@`);
  }
  data.interviewDate = data.dateOffsetDays === "" ? "" : futureIsoDate(data.dateOffsetDays, referenceDate);
  data.apiInterviewTime = data.interviewTime ? toApiInterviewTime(data.interviewTime) : "";
  return data;
}

module.exports = {
  buildWorkflowCase,
  futureIsoDate,
  indexWorkflowCases,
  outcomes,
  toApiInterviewTime
};
