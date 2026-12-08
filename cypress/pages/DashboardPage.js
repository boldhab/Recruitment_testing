import { applicationUrl } from "../support/applicationUrl.js";

const selectors = {
  menuItem: ".oxd-main-menu-item",
  profileDropdown: ".oxd-userdropdown-tab",
  widgetBody: ".orangehrm-dashboard-widget-body",
  widgetLoader: ".orangehrm-dashboard-widget-loader"
};

class DashboardPage {
  verifyDashboard() {
    cy.location("pathname").should("eq", applicationUrl("web/index.php/dashboard/index").pathname);
    cy.get(selectors.profileDropdown).should("be.visible");
    cy.get(selectors.widgetBody).should("exist");
    // Let dashboard requests finish before Recruitment navigation or logout.
    return cy.get(selectors.widgetLoader).should("not.exist");
  }

  openRecruitment() {
    return cy.contains(selectors.menuItem, /^Recruitment$/).click();
  }

  openProfileDropdown() {
    return cy.get(selectors.profileDropdown).click();
  }

  logout() {
    this.openProfileDropdown();
    return cy.contains("a", /^Logout$/).click();
  }
}

export default DashboardPage;
