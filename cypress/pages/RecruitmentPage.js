import { applicationUrl } from "../support/applicationUrl.js";

const tabs = {
  candidates: /^Candidates$/,
  vacancies: /^Vacancies$/
};

class RecruitmentPage {
  verifyRecruitmentPage() {
    const recruitmentPath = applicationUrl("web/index.php/recruitment/").pathname;
    cy.location("pathname").should("satisfy", (pathname) => pathname.startsWith(recruitmentPath));
    return this.verifyNavigationTabs();
  }

  openCandidates() {
    return cy.contains("a", tabs.candidates).click();
  }

  openVacancies() {
    return cy.contains("a", tabs.vacancies).click();
  }

  verifyNavigationTabs() {
    cy.contains("a", tabs.candidates).should("be.visible");
    return cy.contains("a", tabs.vacancies).should("be.visible");
  }
}

export default RecruitmentPage;
