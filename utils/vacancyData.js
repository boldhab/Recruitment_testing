const { resolvePlaceholders } = require("./placeholders");
const { temporaryName } = require("./recruitmentData");

const outcomes = {
  "VAC-01": "saved",
  "VAC-02": "saved",
  "VAC-03": "required",
  "VAC-04": "required",
  "VAC-05": "required",
  "VAC-06": "invalidCount",
  "VAC-07": "matchingRecords",
  "VAC-08": "updated",
  "VAC-09": "persisted",
  "VAC-10": "active",
  "VAC-11": "inactive",
  "VAC-12": "deleted"
};

function indexVacancyCases(rows) {
  const cases = new Map();
  for (const row of rows) {
    const { caseId, expectedOutcome, positions, active } = row;
    if (!Object.hasOwn(outcomes, caseId) || cases.has(caseId)) {
      throw new Error("Vacancy workbook contains an unexpected or duplicate case ID.");
    }
    const validText = ["vacancyName", "jobTitle", "hiringManager", "description"]
      .every((field) => typeof row[field] === "string");
    if (!validText || expectedOutcome !== outcomes[caseId] ||
        !["string", "number"].includes(typeof positions) ||
        (active !== "" && typeof active !== "boolean")) {
      throw new Error(`Invalid workbook fields or expected outcome for ${caseId}.`);
    }
    cases.set(caseId, row);
  }
  const missing = Object.keys(outcomes).filter((id) => !cases.has(id));
  if (missing.length) {
    throw new Error(`Vacancy workbook is missing ${missing.join(", ")}.`);
  }
  return cases;
}

function buildVacancyCase(row, known, runId) {
  // The resolver receives only the three approved values for this fixture.
  const { jobTitle, manager, vacancy } = known;
  const [data] = resolvePlaceholders([row], {
    JOB_TITLE: jobTitle.title,
    HIRING_MANAGER: [manager.firstName, manager.middleName, manager.lastName].filter(Boolean).join(" "),
    TEST_VACANCY: vacancy.name
  });
  if (data.caseId !== "VAC-07" && data.vacancyName) {
    data.vacancyName = temporaryName(data.vacancyName, runId, 50);
  }
  return data;
}

function vacancySetupValues(data, known, { status = data.active, description = data.description } = {}) {
  return {
    name: data.vacancyName,
    jobTitleId: known.jobTitle.id,
    employeeId: known.manager.empNumber,
    numOfPositions: data.positions === "" ? null : data.positions,
    description,
    status,
    isPublished: false
  };
}

module.exports = { indexVacancyCases, buildVacancyCase, vacancySetupValues };
