import CandidatePage from "../pages/CandidatePage.js";
import DashboardPage from "../pages/DashboardPage.js";
import RecruitmentPage from "../pages/RecruitmentPage.js";
import VacancyPage from "../pages/VacancyPage.js";
import { listRecruitmentRecords, requireLocalRecruitmentTarget } from "../support/recruitmentRecords.js";

describe("Task 04A local recruitment preflight", { screenshotOnRunFailure: false }, () => {
  it("reads the local recruitment inventory and verifies both add forms", () => {
    requireLocalRecruitmentTarget();
    const candidatePage = new CandidatePage();
    const vacancyPage = new VacancyPage();
    const dashboard = new DashboardPage();
    const recruitment = new RecruitmentPage();
    const inventory = {};

    cy.loginAsAdmin();
    dashboard.openRecruitment();
    recruitment.verifyNavigationTabs();

    listRecruitmentRecords("jobTitle", { activeOnly: false }).then((records) => {
      inventory.jobTitles = records.map(({ id, title }) => ({ id, title }));
    });
    listRecruitmentRecords("employee", { includeEmployees: "currentAndPast" }).then((records) => {
      inventory.employees = records.map(({ empNumber, terminationId }) => ({ empNumber, terminationId }));
    });
    listRecruitmentRecords("hiringManager").then((records) => {
      inventory.hiringManagers = records.map(({ id, empNumber }) => id ?? empNumber);
    });
    vacancyPage.list().then((records) => {
      inventory.vacancies = records.map(({ id, name, status }) => ({ id, name, status }));
    });
    candidatePage.list().then((records) => {
      inventory.candidates = records.map(({ id, vacancy, status }) => ({
        id, vacancyId: vacancy?.id, status: status?.label
      }));
    });
    listRecruitmentRecords("status").then((records) => {
      inventory.statuses = records.map(({ id, label }) => ({ id, label }));
    });
    cy.then(() => {
      const { reportDir } = Cypress.config("reporterOptions");
      return cy.writeFile(`${reportDir}/recruitment-inventory.json`, inventory, { log: false });
    });

    candidatePage.openAdd();
    candidatePage.form().find('input[name="firstName"]').should("be.visible");
    candidatePage.form().find('input[name="lastName"]').should("be.visible");
    candidatePage.form().contains("label", /^Email/).should("be.visible");
    candidatePage.form().contains("label", /^Vacancy/).should("be.visible");
    candidatePage.form().find('input[type="file"]').should("exist");
    candidatePage.form().find('button[type="submit"]').should("be.visible").and("contain.text", "Save");

    vacancyPage.openAdd();
    vacancyPage.form().contains("label", /^Vacancy Name/).should("be.visible");
    vacancyPage.form().contains("label", /^Job Title/).should("be.visible");
    vacancyPage.form().contains("label", /^Hiring Manager/).should("be.visible");
    vacancyPage.form().contains(/^\s*Active\s*$/).should("be.visible");
    vacancyPage.form().find('button[type="submit"]').should("be.visible").and("contain.text", "Save");
  });
});
