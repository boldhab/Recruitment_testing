import DashboardPage from "../pages/DashboardPage.js";
import LoginPage from "../pages/LoginPage.js";
import RecruitmentPage from "../pages/RecruitmentPage.js";
import { applicationUrl } from "../support/applicationUrl.js";

const describeLocal = Cypress.expose("targetEnvironment") === "local" ? describe : describe.skip;

describeLocal("Local OrangeHRM verification", () => {
  const dashboard = new DashboardPage();
  const login = new LoginPage();
  const recruitment = new RecruitmentPage();
  const candidatesPath = "web/index.php/recruitment/viewCandidates";

  it("opens the Candidates and Vacancies pages as an administrator", () => {
    cy.loginAsAdmin();
    dashboard.openRecruitment();
    recruitment.verifyRecruitmentPage();
    recruitment.openCandidates();
    cy.location("pathname").should("eq", applicationUrl(candidatesPath).pathname);
    recruitment.openVacancies();
    cy.location("pathname").should("eq", applicationUrl("web/index.php/recruitment/viewJobVacancy").pathname);
  });

  it("returns to the login page after logout", () => {
    cy.loginAsAdmin();
    dashboard.logout();
    login.verifyLoginPage();
  });

  it("redirects an unauthenticated visitor from Candidates to login", () => {
    cy.visit(applicationUrl(candidatesPath).href);
    login.verifyLoginPage();
  });
});
