import DashboardPage from "./DashboardPage.js";
import { applicationUrl } from "../support/applicationUrl.js";

const loginPath = "web/index.php/auth/login";
const selectors = {
  username: 'input[name="username"]',
  password: 'input[name="password"]',
  submit: 'button[type="submit"]',
  requiredMessage: ".oxd-input-field-error-message"
};

class LoginPage {
  visit() {
    return cy.visit(applicationUrl(loginPath).href);
  }

  enterUsername(username) {
    const value = String(username ?? "");

    // Clear the field first so a blank test value also works on a filled form.
    cy.get(selectors.username, { log: false }).clear({ log: false });
    if (value !== "") {
      cy.get(selectors.username, { log: false }).type(value, {
        log: false,
        parseSpecialCharSequences: false
      });
    }
  }

  enterPassword(password) {
    const value = String(password ?? "");

    cy.get(selectors.password, { log: false }).clear({ log: false });
    if (value !== "") {
      cy.get(selectors.password, { log: false }).type(value, {
        log: false,
        parseSpecialCharSequences: false
      });
    }
  }

  clickLogin() {
    return cy.get(selectors.submit).click();
  }

  login(username, password) {
    this.enterUsername(username);
    this.enterPassword(password);
    return this.clickLogin();
  }

  verifyLoginSuccess() {
    return new DashboardPage().verifyDashboard();
  }

  verifyInvalidCredentials() {
    return cy.contains(/^Invalid credentials$/).should("be.visible");
  }

  verifyRequiredFields(expectedCount = 2) {
    return cy.get(selectors.requiredMessage)
      .should("have.length", expectedCount)
      .each((message) => {
        cy.wrap(message).should("be.visible").and("have.text", "Required");
      });
  }

  verifyLoginPage() {
    cy.location("pathname").should("eq", applicationUrl(loginPath).pathname);
    cy.get(selectors.username).should("be.visible");
    cy.get(selectors.password).should("be.visible");
    return cy.get(selectors.submit).should("be.visible");
  }
}

export default LoginPage;
