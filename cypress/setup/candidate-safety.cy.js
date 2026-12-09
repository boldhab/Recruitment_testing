import CandidatePage from "../pages/CandidatePage.js";
import { discoverCandidatePrerequisites } from "../support/candidatePrerequisites.js";
import { requireLocalRecruitmentTarget, TemporaryRecruitmentRecords } from "../support/recruitmentRecords.js";
import { buildCandidateCase } from "../../utils/recruitmentData.js";

describe("Task 04B candidate safety verification", { screenshotOnRunFailure: false }, () => {
  const page = new CandidatePage();
  let records;

  beforeEach(() => {
    requireLocalRecruitmentTarget();
    cy.loginAsAdmin();
    cy.visit("web/index.php/recruitment/viewCandidates");
    records = new TemporaryRecruitmentRecords();
  });

  afterEach(() => records?.cleanup());

  it("inventories the four persistent prerequisites and candidate IDs", () => {
    discoverCandidatePrerequisites().then(({ jobTitle, manager, vacancy, candidate }) =>
      page.list().then((candidates) => cy.writeFile(
        `${Cypress.config("reporterOptions").reportDir}/candidate-inventory.json`,
        {
          jobTitle, manager, vacancy, candidate,
          candidateIds: candidates.map(({ id }) => id).sort((a, b) => a - b)
        },
        { log: false }
      ))
    );
  });

  it("deletes only a disposable candidate and confirms its absence", function () {
    if (!Cypress.expose("allowRecordChanges")) this.skip();

    cy.requireRecordChanges({ checkPage: true });
    cy.task("readExcel", "cypress/fixtures/candidates.xlsx", { log: false })
      .then((rows) => cy.task("recruitmentRunId").then((runId) =>
        buildCandidateCase(rows.find(({ caseId }) => caseId === "CAN-02"), runId)
      ))
      .then(({ firstName, lastName, email }) => records.create("candidate", { firstName, lastName, email }))
      .then(({ id }) => {
        page.get(id).its("id").should("equal", id);
        records.cleanup();
        page.get(id).should("equal", null);
      });
  });
});
