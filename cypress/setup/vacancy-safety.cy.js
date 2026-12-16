import VacancyPage from "../pages/VacancyPage.js";
import { discoverCandidatePrerequisites } from "../support/candidatePrerequisites.js";
import {
  listRecruitmentRecords, requireLocalRecruitmentTarget, TemporaryRecruitmentRecords
} from "../support/recruitmentRecords.js";
import { buildVacancyCase, indexVacancyCases, vacancySetupValues } from "../../utils/vacancyData.js";

describe("Task 05 vacancy safety verification", { screenshotOnRunFailure: false }, () => {
  const page = new VacancyPage();
  let known;
  let records;

  beforeEach(() => {
    requireLocalRecruitmentTarget();
    records = new TemporaryRecruitmentRecords();
    cy.loginAsAdmin();
    page.open();
    discoverCandidatePrerequisites().then((result) => { known = result; });
  });

  afterEach(() => records?.cleanup());

  it("inventories the exact prerequisites and current vacancy and candidate IDs", () => {
    const ids = (items) => items.map(({ id }) => id).sort((a, b) => a - b);
    page.list().then((vacancies) =>
      listRecruitmentRecords("candidate").then((candidates) => cy.writeFile(
        `${Cypress.config("reporterOptions").reportDir}/vacancy-inventory.json`,
        { ...known, vacancyIds: ids(vacancies), candidateIds: ids(candidates) },
        { log: false }
      ))
    );
  });

  it("cleans up exactly one disposable vacancy and confirms its absence", function () {
    if (!Cypress.expose("allowRecordChanges")) this.skip();

    cy.requireRecordChanges({ checkPage: true });
    cy.task("readExcel", "cypress/fixtures/vacancies.xlsx", { log: false })
      .then((rows) => cy.task("recruitmentRunId", null, { log: false }).then((runId) =>
        buildVacancyCase(indexVacancyCases(rows).get("VAC-12"), known, runId)
      ))
      .then((data) => records.create("vacancy", vacancySetupValues(data, known)))
      .then(({ id, name }) => {
        page.get(id).should("include", { id, name });
        records.cleanup();
        return page.get(id).should("equal", null);
      });
  });
});
