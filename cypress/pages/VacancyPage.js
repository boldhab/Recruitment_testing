import { applicationUrl } from "../support/applicationUrl.js";
import { getRecruitmentRecord, listRecruitmentRecords } from "../support/recruitmentRecords.js";

class VacancyPage {
  openAdd() {
    return cy.visit(applicationUrl("web/index.php/recruitment/addJobVacancy").href);
  }

  form() {
    return cy.contains("h6", /^Add Vacancy$/).closest(".orangehrm-card-container").find("form");
  }

  list(filters) {
    return listRecruitmentRecords("vacancy", { model: "detailed", ...filters });
  }

  get(id) {
    return getRecruitmentRecord("vacancy", id);
  }
}

export default VacancyPage;
