import { applicationUrl } from "../support/applicationUrl.js";
import {
  getCandidateAllowedActions,
  getCandidateHistory,
  getRecruitmentRecord,
  listRecruitmentRecords
} from "../support/recruitmentRecords.js";

const addPath = "web/index.php/recruitment/addCandidate";
const statusActionPath = "web/index.php/recruitment/changeCandidateVacancyStatus";
const candidatesApi = "**/api/v2/recruitment/candidates";
const errorSelector = ".oxd-input-field-error-message";
const inputGroup = ".oxd-input-group";
const rowSelector = ".oxd-table-card .oxd-table-row";

function exactText(value) {
  return new RegExp(`^\\s*${Cypress._.escapeRegExp(value).replaceAll(" ", "\\s+")}\\s*$`);
}

class CandidatePage {
  open() {
    return cy.visit(applicationUrl("web/index.php/recruitment/viewCandidates").href);
  }

  openAdd() {
    return cy.visit(applicationUrl(addPath).href);
  }

  openProfile(id) {
    return cy.visit(applicationUrl(`${addPath}/${id}`).href);
  }

  expectProfileRoute(id) {
    return cy.location("pathname").should("equal", applicationUrl(`${addPath}/${id}`).pathname);
  }

  form() {
    return cy.get(".orangehrm-save-candidate-page form");
  }

  profile() {
    return cy.contains("h6", exactText("Candidate Profile")).closest(".orangehrm-card-container");
  }

  filters() {
    return cy.get(".orangehrm-candidate-page form");
  }

  field(scope, label) {
    return scope.contains("label", exactText(label)).closest(inputGroup);
  }

  nameInput(scope, name) {
    return scope.find(`input[name="${name}"]`);
  }

  emailInput(scope) {
    return this.field(scope, "Email").find("input");
  }

  fill(data) {
    for (const name of ["firstName", "lastName"]) {
      if (data[name]) this.nameInput(this.form(), name).type(data[name]);
    }
    if (data.email) this.emailInput(this.form()).type(data.email);
    if (data.vacancy) this.select(this.form(), "Vacancy", data.vacancy);
  }

  select(scope, label, option) {
    this.field(scope, label).find(".oxd-select-text").click();
    return cy.contains('[role="option"]', exactText(option)).click();
  }

  upload(document) {
    return this.form().find('input[type="file"]').selectFile(`cypress/fixtures/${document}`, { force: true });
  }

  save(scope) {
    cy.requireRecordChanges({ checkPage: true });
    return scope.find('button[type="submit"]').should("contain.text", "Save").click();
  }

  expectError(field, message) {
    const input = field === "email" ? this.emailInput(this.form()) : this.nameInput(this.form(), field);
    return input.closest(inputGroup).find(errorSelector).should("contain.text", message);
  }

  expectResumeError(message) {
    return this.field(this.form(), "Resume").find(errorSelector).should("contain.text", message);
  }

  watchCreation(onSuccess) {
    return cy.intercept("POST", candidatesApi, (request) => {
      request.on("after:response", (response) => {
        if (response.statusCode >= 200 && response.statusCode < 300 && response.body?.data) {
          onSuccess({
            request: { method: request.method, url: request.url, body: request.body },
            response
          });
        }
      });
    }).as("candidateCreation");
  }

  watchNewAttachment() {
    return cy.intercept("POST", "**/api/v2/recruitment/candidate/attachments").as("candidateAttachment");
  }

  typeCandidateName(name) {
    return this.field(this.filters(), "Candidate Name").find("input").type(name);
  }

  selectCandidateName(query, fullName) {
    this.typeCandidateName(query);
    return cy.contains('[role="option"]', exactText(fullName)).click();
  }

  search(query) {
    cy.intercept({ method: "GET", pathname: "**/api/v2/recruitment/candidates", query })
      .as("candidateSearch");
    this.filters().find('button[type="submit"]').should("contain.text", "Search").click();
    return cy.wait("@candidateSearch").its("response.statusCode").should("equal", 200);
  }

  row(name) {
    return cy.contains(`${rowSelector} .oxd-table-cell`, exactText(name)).closest(rowSelector);
  }

  expectColumn(index, value) {
    return cy.get(rowSelector).should(($rows) => {
      expect($rows.length).to.be.greaterThan(0);
      for (const row of $rows) {
        // The first cell contains the row selection checkbox.
        expect(row.querySelectorAll(".oxd-table-cell")[index].textContent.replace(/\s+/g, " ").trim())
          .to.equal(value);
      }
    });
  }

  viewCandidate(name) {
    return this.row(name).find("button").filter(":has(.bi-eye-fill)").click();
  }

  expectProfile(data) {
    this.nameInput(this.profile(), "firstName").should("have.value", data.firstName);
    this.nameInput(this.profile(), "lastName").should("have.value", data.lastName);
    this.emailInput(this.profile()).should("have.value", data.email).and("be.disabled");
    if (data.vacancy) {
      this.field(this.profile(), "Job Vacancy").should("contain.text", data.vacancy);
    }
  }

  updateEmail(id, email) {
    this.expectProfileRoute(id);
    cy.requireRecordChanges({ checkPage: true });
    cy.intercept("PUT", `${candidatesApi}/${id}`).as("candidateUpdate");
    this.profile().contains("label", exactText("Edit")).click();
    this.emailInput(this.profile()).should("be.enabled").clear().type(email);
    this.save(this.profile());
    cy.wait("@candidateUpdate").its("response.statusCode").should("equal", 200);
    return this.emailInput(this.profile()).should("have.value", email).and("be.disabled");
  }

  expectResume(name) {
    return this.profile().find(".orangehrm-file-name").should("have.attr", "title", name);
  }

  downloadResume(id) {
    return cy.request({
      url: applicationUrl(`web/index.php/recruitment/viewCandidateAttachment/candidateId/${id}`).href,
      encoding: "binary",
      followRedirect: false,
      log: false
    });
  }

  list(filters) {
    return listRecruitmentRecords("candidate", { model: "detailed", ...filters });
  }

  get(id) {
    return getRecruitmentRecord("candidate", id);
  }

  stage() {
    return cy.contains("h6", exactText("Application Stage")).closest(".orangehrm-card-container");
  }

  expectStageStatus(status) {
    cy.get(".oxd-loading-spinner").should("not.exist");
    return this.stage().find(".orangehrm-recruitment-status")
      .should("be.visible")
      .and(($status) => {
        expect($status.text().replace(/\s+/g, " ").trim()).to.equal(`Status: ${status}`);
      });
  }

  expectStageActions(expectedAllowed, expectedDisallowed = []) {
    this.stage().find(".orangehrm-recruitment-status").should("be.visible");
    cy.get(".oxd-loading-spinner").should("not.exist");

    if (!expectedAllowed.length) {
      return this.stage().find("button").should("have.length", 0);
    }

    this.stage().find("button").should("have.length", expectedAllowed.length);
    for (const label of expectedAllowed) {
      this.stage().contains("button", exactText(label)).should("be.visible");
    }
    for (const label of expectedDisallowed) {
      this.stage().contains("button", exactText(label)).should("not.exist");
    }
    return this.stage();
  }

  openWorkflowAction(label) {
    return this.stage().contains("button", exactText(label)).should("be.visible").click();
  }

  actionForm() {
    return cy.get(".orangehrm-card-container form");
  }

  expectActionForm(heading, currentStatus) {
    cy.location("pathname").should("equal", applicationUrl(statusActionPath).pathname);
    cy.contains("h6", exactText(heading)).should("be.visible");
    return this.field(this.actionForm(), "Current Status")
      .find("input")
      .should("have.value", currentStatus);
  }

  submitActionNote(id, { heading, currentStatus, note, actionPath }) {
    this.expectActionForm(heading, currentStatus);
    if (note) {
      this.field(this.actionForm(), "Notes").find("textarea")
        .clear()
        .type(note, { parseSpecialCharSequences: false });
    }
    cy.intercept("PUT", `${candidatesApi}/${id}/${actionPath}`).as("workflowAction");
    this.save(this.actionForm());
    return cy.wait("@workflowAction").then(({ response }) => {
      expect(response?.statusCode, `${heading} response`).to.equal(200);
      return this.expectProfileRoute(id).then(() => response.body.data);
    });
  }

  scheduleInterview(id, {
    interviewTitle,
    interviewer,
    interviewDate,
    interviewTime,
    notes,
    currentStatus = "Shortlisted"
  }) {
    this.expectActionForm("Schedule Interview", currentStatus);
    this.field(this.actionForm(), "Interview Title").find("input")
      .clear()
      .type(interviewTitle, { parseSpecialCharSequences: false });
    this.field(this.actionForm(), "Interviewer").find("input").type(interviewer);
    cy.contains('[role="option"]', exactText(interviewer)).click();
    if (notes) {
      this.field(this.actionForm(), "Notes").find("textarea")
        .clear()
        .type(notes, { parseSpecialCharSequences: false });
    }
    this.field(this.actionForm(), "Date").find("input").clear().type(interviewDate);
    // Dismiss the calendar popover so subsequent controls remain uncovered.
    cy.contains("h6", exactText("Schedule Interview")).click();
    if (interviewTime) {
      this.field(this.actionForm(), "Time").find("input").clear().type(interviewTime);
      cy.contains("h6", exactText("Schedule Interview")).click();
    }
    cy.intercept("POST", `${candidatesApi}/${id}/shedule-interview`).as("scheduleInterview");
    this.save(this.actionForm());
    return cy.wait("@scheduleInterview").then(({ response }) => {
      expect(response?.statusCode, "Schedule Interview response").to.equal(200);
      return this.expectProfileRoute(id).then(() => response.body);
    });
  }

  expectHistoryEntry(pattern) {
    return cy.contains(".oxd-table-card .oxd-table-row .oxd-table-cell", pattern).should("be.visible");
  }

  allowedActions(id) {
    return getCandidateAllowedActions(id);
  }

  history(id) {
    return getCandidateHistory(id);
  }
}

export default CandidatePage;
