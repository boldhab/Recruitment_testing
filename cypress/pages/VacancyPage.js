import { applicationUrl } from "../support/applicationUrl.js";
import { getRecruitmentRecord, listRecruitmentRecords } from "../support/recruitmentRecords.js";

const addPath = "web/index.php/recruitment/addJobVacancy";
const listPath = "web/index.php/recruitment/viewJobVacancy";
const apiPath = "web/index.php/api/v2/recruitment/vacancies";
const publishingLabel = "Publish in RSS Feed and Web Page";

function exactText(value) {
  return new RegExp(`^\\s*${Cypress._.escapeRegExp(value).replaceAll(" ", "\\s+")}\\s*$`);
}

class VacancyPage {
  open() {
    return cy.visit(applicationUrl(listPath).href);
  }

  openAdd() {
    return cy.visit(applicationUrl(addPath).href);
  }

  clickAdd() {
    return cy.contains(".orangehrm-header-container button", exactText("Add")).click();
  }

  form() {
    return cy.contains("h6", /^(Add|Edit) Vacancy$/).closest(".orangehrm-card-container").find("form");
  }

  field(scope, label) {
    return scope.contains("label", exactText(label)).closest(".oxd-input-group");
  }

  input(label) {
    return this.field(this.form(), label).find("input, textarea");
  }

  enter(label, value) {
    return this.input(label).clear().type(String(value), { parseSpecialCharSequences: false });
  }

  select(scope, label, option) {
    this.field(scope, label).find(".oxd-select-text").click();
    return cy.contains('[role="option"]', exactText(option)).click();
  }

  fill(data) {
    if (data.vacancyName) this.enter("Vacancy Name", data.vacancyName);
    if (data.jobTitle) this.select(this.form(), "Job Title", data.jobTitle);
    if (data.hiringManager) {
      this.enter("Hiring Manager", data.hiringManager);
      cy.contains('[role="option"]', exactText(data.hiringManager)).click();
    }
    if (data.positions !== "") this.enter("Number of Positions", data.positions);
    if (data.description) this.enter("Description", data.description);
    if (data.active !== "") this.setSwitch("Active", data.active);
  }

  switchInput(label) {
    return this.form().contains("p", exactText(label))
      .parent().find('input[type="checkbox"]');
  }

  setSwitch(label, checked) {
    return this.switchInput(label).then(($input) => {
      if ($input.prop("checked") !== checked) {
        return cy.wrap($input).siblings(".oxd-switch-input").click();
      }
    });
  }

  setPublication(checked) {
    return this.setSwitch(publishingLabel, checked);
  }

  expectPublication(checked) {
    return this.switchInput(publishingLabel).should(checked ? "be.checked" : "not.be.checked");
  }

  expectActive(checked) {
    return this.switchInput("Active").should(checked ? "be.checked" : "not.be.checked");
  }

  expectDetails(data, { status, isPublished }) {
    this.input("Vacancy Name").should("have.value", data.vacancyName);
    this.field(this.form(), "Job Title").find(".oxd-select-text-input").should("have.text", data.jobTitle);
    this.input("Hiring Manager").should(($input) => {
      // An empty middle name leaves an extra space in the displayed full name.
      expect($input.val().trim().replace(/\s+/g, " ")).to.equal(data.hiringManager);
    });
    this.input("Description").should("have.value", data.description);
    this.input("Number of Positions").should("have.value", String(data.positions));
    this.expectActive(status);
    return this.expectPublication(isPublished);
  }

  save() {
    cy.requireRecordChanges({ checkPage: true });
    return this.form().find('button[type="submit"]').should("contain.text", "Save").click();
  }

  validationResult(field, completedRequest) {
    const message = ($body) => $body.find("form label")
      .filter((_, label) => exactText(field).test(label.textContent))
      .closest(".oxd-input-group").find(".oxd-input-field-error-message").text().trim();
    return cy.get("body").should(($body) => {
      expect(message($body) || completedRequest(), `validation or server response for ${field}`).to.be.ok;
    }).then(($body) => message($body));
  }

  watchCreation(capture) {
    return cy.intercept("POST", applicationUrl(apiPath).href, (request) => {
      request.continue((response) => capture({ request, response }));
    }).as("vacancyCreation");
  }

  saveEdit({ id, name }) {
    const url = applicationUrl(`${apiPath}/${id}`).href;
    cy.intercept("PUT", `${applicationUrl(apiPath).href}/*`, (request) => {
      if (request.url !== url || request.body?.name !== name) {
        request.reply({ statusCode: 400, body: { error: "Unexpected vacancy update identity" } });
      }
    }).as("vacancyUpdate");
    this.expectEditRoute(id);
    this.save();
    return cy.wait("@vacancyUpdate").then(({ response }) => {
      expect(response?.statusCode, "update response").to.be.within(200, 299);
      expect(response.body.data.id, "updated vacancy ID").to.equal(id);
    });
  }

  expectEditRoute(id) {
    return cy.location("pathname").should("equal", applicationUrl(`${addPath}/${id}`).pathname);
  }

  search({ id, name, status }) {
    cy.intercept({
      method: "GET",
      pathname: applicationUrl(apiPath).pathname,
      query: { vacancyId: String(id) }
    }).as("vacancySearch");
    const label = status ? name : `${name} (Closed)`;
    this.select(cy.get(".oxd-table-filter form"), "Vacancy", label);
    cy.contains(".oxd-table-filter button", exactText("Search")).click();
    return cy.wait("@vacancySearch").then(({ response }) => {
      expect(response?.statusCode, "vacancy search response").to.equal(200);
      expect(response.body.data.map((record) => record.id), "matching vacancy IDs").to.deep.equal([id]);
    });
  }

  row(name) {
    return cy.contains(".orangehrm-vacancy-list .oxd-table-cell", exactText(name)).closest(".oxd-table-row");
  }

  expectAbsentFromTable(name) {
    return cy.contains(".orangehrm-vacancy-list .oxd-table-cell", exactText(name)).should("not.exist");
  }

  edit({ id, name }) {
    this.row(name).find("button").filter(":has(.bi-pencil-fill)").click();
    this.expectEditRoute(id);
    return this.input("Vacancy Name").should("have.value", name);
  }

  remove({ id, name }) {
    const url = applicationUrl(apiPath).href;
    cy.intercept("DELETE", url, (request) => {
      const ids = request.body?.ids;
      if (!Array.isArray(ids) || ids.length !== 1 || ids[0] !== id) {
        request.reply({ statusCode: 400, body: { error: "Unexpected vacancy deletion ID" } });
      }
    }).as("vacancyDeletion");
    this.row(name).find("button").filter(":has(.bi-trash)").click();
    const confirmationButton = () => cy.get('[role="dialog"]')
      .contains(".orangehrm-modal-footer button", exactText("Yes, Delete"));
    confirmationButton().should("be.visible");
    cy.requireRecordChanges({ checkPage: true });
    confirmationButton().click();
    return cy.wait("@vacancyDeletion").then(({ response }) => {
      expect(response?.statusCode, "vacancy deletion response").to.be.within(200, 299);
      return response.body.data;
    });
  }

  list(filters) {
    return listRecruitmentRecords("vacancy", { model: "detailed", ...filters });
  }

  get(id) {
    return getRecruitmentRecord("vacancy", id);
  }
}

export default VacancyPage;
