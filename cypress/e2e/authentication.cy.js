import DashboardPage from "../pages/DashboardPage.js";
import LoginPage from "../pages/LoginPage.js";
import { applicationUrl } from "../support/applicationUrl.js";
import { adminCredentialKeys, resolvePlaceholders } from "../../utils/placeholders.js";

const expectedOutcomes = {
  "AUTH-01": "dashboard",
  "AUTH-02": "invalidCredentials",
  "AUTH-03": "invalidCredentials",
  "AUTH-04": "required",
  "AUTH-05": "loginRequired",
  "AUTH-06": "loginRequired"
};
const protectedRecruitmentPath = "web/index.php/recruitment/viewCandidates";

describe("OrangeHRM authentication", { screenshotOnRunFailure: false }, () => {
  const login = new LoginPage();
  const dashboard = new DashboardPage();
  let cases;

  before(() => {
    if (Cypress.expose("targetEnvironment") !== "local" ||
        Cypress.expose("allowRecordChanges") !== false) {
      throw new Error("Run the authentication suite on a local target with record changes disabled.");
    }

    return cy.task("readExcel", "cypress/fixtures/authentication.xlsx", { log: false }).then((rows) => {
      const caseIds = rows.map(({ caseId }) => caseId);
      expect(new Set(caseIds).size, "unique authentication case IDs").to.equal(caseIds.length);
      expect(caseIds, "authentication case IDs").to.have.members(Object.keys(expectedOutcomes));

      for (const { caseId, scenario, username, password, expectedOutcome } of rows) {
        expect(expectedOutcome, `${caseId} expected outcome`).to.equal(expectedOutcomes[caseId]);
        if (typeof scenario !== "string" || !scenario.trim() ||
            typeof username !== "string" || typeof password !== "string") {
          throw new Error(`${caseId} requires a scenario and text credential cells.`);
        }
      }

      return cy.env(adminCredentialKeys, { log: false }).then((settings) => {
        cases = new Map(resolvePlaceholders(rows, settings).map((row) => [row.caseId, row]));
      });
    });
  });

  function submitCredentials(caseId) {
    const { username, password } = cases.get(caseId);
    return login.login(username, password);
  }

  function verifyProtectedRecruitmentRedirect() {
    cy.visit(applicationUrl(protectedRecruitmentPath).href);
    return login.verifyLoginPage();
  }

  describe("Login form", () => {
    beforeEach(() => {
      login.visit();
      login.verifyLoginPage();
    });

    it("AUTH-01 - Valid Login", () => {
      submitCredentials("AUTH-01");
      login.verifyLoginSuccess();
    });

    it("AUTH-02 - Invalid Username", () => {
      submitCredentials("AUTH-02");
      login.verifyInvalidCredentials();
      login.verifyLoginPage();
      verifyProtectedRecruitmentRedirect();
    });

    it("AUTH-03 - Invalid Password", () => {
      submitCredentials("AUTH-03");
      login.verifyInvalidCredentials();
      login.verifyLoginPage();
      verifyProtectedRecruitmentRedirect();
    });

    it("AUTH-04 - Empty Credentials", () => {
      submitCredentials("AUTH-04");
      login.verifyRequiredFields();
      login.verifyLoginPage();
      verifyProtectedRecruitmentRedirect();
    });
  });

  describe("Protected recruitment access", () => {
    it("AUTH-05 - Unauthorized Access", () => {
      const protectedUrl = applicationUrl(protectedRecruitmentPath).href;
      cy.request({ url: protectedUrl, followRedirect: false, log: false })
        .its("status").should("eq", 302);
      verifyProtectedRecruitmentRedirect();
    });

    it("AUTH-06 - Successful Logout", () => {
      login.visit();
      submitCredentials("AUTH-06");
      login.verifyLoginSuccess();
      dashboard.logout();
      login.verifyLoginPage();
      verifyProtectedRecruitmentRedirect();
    });
  });
});
