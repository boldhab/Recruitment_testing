import LoginPage from "../pages/LoginPage.js";

describe("OrangeHRM Smoke Test", () => {
  it("Verify login page is available", () => {
    const loginPage = new LoginPage();

    loginPage.visit();
    loginPage.verifyLoginPage();
  });
});
