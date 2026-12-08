import LoginPage from "../pages/LoginPage.js";
import { adminCredentialKeys, requireConfiguredText } from "../../utils/placeholders.js";

Cypress.Commands.add("loginAsAdmin", () => {
  return cy.env(adminCredentialKeys, { log: false }).then((settings) => {
    const username = requireConfiguredText(settings, "ADMIN_USERNAME");
    const password = requireConfiguredText(settings, "ADMIN_PASSWORD");
    const login = new LoginPage();

    login.visit();
    login.login(username, password);
    return login.verifyLoginSuccess();
  });
});

Cypress.Commands.add("requireRecordChanges", ({ checkPage = false } = {}) => {
  const activeBaseUrl = Cypress.config("baseUrl");

  if (checkPage) {
    return cy.location().then(({ origin, pathname }) =>
      cy.task("requireRecordChanges", { activeBaseUrl, pageUrl: origin + pathname })
    );
  }

  return cy.task("requireRecordChanges", { activeBaseUrl });
});
