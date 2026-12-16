import VacancyPage from "../pages/VacancyPage.js";
import { discoverCandidatePrerequisites } from "../support/candidatePrerequisites.js";
import { applicationUrl } from "../support/applicationUrl.js";
import { requireLocalRecruitmentTarget, TemporaryRecruitmentRecords } from "../support/recruitmentRecords.js";
import { buildVacancyCase, indexVacancyCases, vacancySetupValues } from "../../utils/vacancyData.js";

const invalidCases = [
  ["VAC-03", "Missing Vacancy Name", "Vacancy Name", "Required"],
  ["VAC-04", "Missing Job Title", "Job Title", "Required"],
  ["VAC-05", "Missing Hiring Manager", "Hiring Manager", "Required"],
  ["VAC-06", "Invalid Position Count", "Number of Positions", "Should be a numeric value"]
];

describe("Vacancy Management", { screenshotOnRunFailure: false }, () => {
  const page = new VacancyPage();
  let cases;
  let known;
  let records;
  let observed;

  function login() {
    return cy.session("local vacancy administrator", () => cy.loginAsAdmin(), {
      validate() {
        return cy.request({
          url: applicationUrl("web/index.php/recruitment/viewJobVacancy").href,
          followRedirect: false,
          log: false
        }).its("status").should("equal", 200);
      }
    });
  }

  before(() => {
    requireLocalRecruitmentTarget();
    cy.requireRecordChanges();
    cy.task("readExcel", "cypress/fixtures/vacancies.xlsx", { log: false })
      .then((rows) => { cases = indexVacancyCases(rows); });
    login();
    page.open();
    discoverCandidatePrerequisites().then((result) => { known = result; });
  });

  beforeEach(() => {
    records = new TemporaryRecruitmentRecords();
    observed = [];
    cy.requireRecordChanges();
    login();
  });

  afterEach(() =>
    cy.wrap(observed, { log: false }).each(({ interception, name, missingNameProof }) =>
      records.recordVacancyCreation(interception, name, missingNameProof)
    ).then(() => records.cleanup())
  );

  function withData(id, exercise) {
    if (id === "VAC-07" || !cases.get(id).vacancyName) {
      return exercise(buildVacancyCase(cases.get(id), known));
    }
    return cy.task("recruitmentRunId", null, { log: false })
      .then((runId) => exercise(buildVacancyCase(cases.get(id), known, runId)));
  }

  function watchCreation(data, existingIds = []) {
    let completed;
    page.watchCreation((interception) => {
      const { response } = interception;
      completed = response.statusCode;
      if (response.statusCode >= 200 && response.statusCode < 300 && response.body?.data?.id) {
        const missingNameProof = data.vacancyName === "" ? {
          existingIds, jobTitleId: known.jobTitle.id, employeeId: known.manager.empNumber
        } : undefined;
        observed.push({ interception, name: data.vacancyName, missingNameProof });
      }
    });
    return () => completed;
  }

  function evidence(caseId, details) {
    return cy.writeFile(
      `${Cypress.config("reporterOptions").reportDir}/${caseId}.json`, details, { log: false }
    );
  }

  function add(data, { mandatoryOnly = false } = {}) {
    page.open();
    page.clickAdd();
    page.fill(data);
    if (mandatoryOnly) {
      page.input("Description").should("have.value", "");
      page.input("Number of Positions").should("have.value", "");
      page.expectActive(true);
      page.expectPublication(true);
    } else {
      page.setPublication(false);
    }
    watchCreation(data);
    page.save();
    return cy.wait("@vacancyCreation").then((interception) =>
      records.recordVacancyCreation(interception, data.vacancyName)
    ).then((record) => page.expectEditRoute(record.id).then(() => record));
  }

  function openRecord(record) {
    page.open();
    page.search(record);
    return page.edit(record);
  }

  function expectValues(record, data, { status = data.active, isPublished = false } = {}) {
    page.expectDetails(data, { status, isPublished });
    return page.get(record.id).then((stored) => {
      expect(stored).to.include({
        id: record.id, name: data.vacancyName, status, isPublished,
        numOfPositions: data.positions === "" ? null : data.positions
      });
      expect(stored.description ?? "").to.equal(data.description);
      expect(stored.jobTitle.id).to.equal(known.jobTitle.id);
      expect(stored.hiringManager.id).to.equal(known.manager.empNumber);
    });
  }

  it("VAC-01 - Create Valid Vacancy", () => withData("VAC-01", (data) =>
    add(data).then((record) => {
      openRecord(record);
      return expectValues(record, data);
    })
  ));

  it("VAC-02 - Create Vacancy with Required Fields Only", () => withData("VAC-02", (data) =>
    add(data, { mandatoryOnly: true }).then((record) => {
      openRecord(record);
      return expectValues(record, data, { status: true, isPublished: true });
    })
  ));

  for (const [id, title, field, message] of invalidCases) {
    it(`${id} - ${title}`, () => withData(id, (data) => {
      const matchingIds = () => page.list(data.vacancyName ? { name: data.vacancyName } : {})
        .then((items) => items.filter(({ name }) => (name ?? "") === data.vacancyName)
          .map((record) => record.id).sort((a, b) => a - b));

      return matchingIds().then((before) => {
        page.openAdd();
        page.fill(data);
        page.setPublication(false);
        const completedRequest = watchCreation(data, before);
        if (id === "VAC-06") page.input(field).should("have.value", data.positions);
        page.save();
        return page.validationResult(field, completedRequest).then((validation) =>
          cy.get("@vacancyCreation.all").then((requests) => matchingIds().then((after) =>
            evidence(id, {
              field, submitted: id === "VAC-06" ? data.positions : "",
              validation, createRequests: requests.length, createStatus: completedRequest() ?? null,
              before, after
            }).then(() => {
              expect(after, "exact vacancy IDs before and after submitting").to.deep.equal(before);
              expect(validation, `${field} validation`).to.equal(message);
              expect(requests, "create requests").to.have.length(0);
            })
          ))
        );
      });
    }));
  }

  it("VAC-07 - Search Vacancy", () => withData("VAC-07", (data) => {
    expect(data.vacancyName, "Excel search target").to.equal(known.vacancy.name);
    page.open();
    page.search(known.vacancy);
    return page.row(data.vacancyName).should("be.visible").and("contain.text", known.jobTitle.title);
  }));

  function editDescription(data, reopen) {
    return page.open().then(() =>
      records.create("vacancy", vacancySetupValues(data, known, { description: "" }))
    ).then((record) => {
      openRecord(record);
      page.enter("Description", data.description);
      page.saveEdit(record);
      if (reopen) openRecord(record);
      return expectValues(record, data);
    });
  }

  it("VAC-08 - Edit Vacancy", () => withData("VAC-08", (data) => editDescription(data, false)));
  it("VAC-09 - Vacancy Data Persistence", () => withData("VAC-09", (data) => editDescription(data, true)));

  function changeStatus(data, initial) {
    return page.open().then(() =>
      records.create("vacancy", vacancySetupValues(data, known, { status: initial }))
    ).then((record) => {
      expect(record.status, "initial persisted status").to.equal(initial);
      openRecord(record);
      page.expectActive(initial);
      page.setSwitch("Active", data.active);
      page.saveEdit(record);
      openRecord({ ...record, status: data.active });
      return expectValues(record, data);
    });
  }

  it("VAC-10 - Activate Vacancy", () => withData("VAC-10", (data) => changeStatus(data, false)));
  it("VAC-11 - Deactivate Vacancy", () => withData("VAC-11", (data) => changeStatus(data, true)));

  it("VAC-12 - Delete Test-Owned Vacancy", () => withData("VAC-12", (data) =>
    page.open().then(() => records.create("vacancy", vacancySetupValues(data, known))).then((record) => {
      page.search(record);
      records.deleteVacancy(record.id, (owned) => page.remove(owned));
      page.expectAbsentFromTable(record.name);
      return page.list({ name: record.name }).then((matches) => {
        expect(matches.filter(({ id, name }) => id === record.id || name === record.name)).to.deep.equal([]);
        return evidence(data.caseId, {
          id: record.id, name: record.name, dependentCandidates: 0,
          confirmation: "Yes, Delete", absentById: true, absentInSearch: true
        });
      });
    })
  ));
});
