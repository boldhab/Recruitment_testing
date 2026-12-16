import CandidatePage from "../pages/CandidatePage.js";
import RecruitmentPage from "../pages/RecruitmentPage.js";
import { applicationUrl } from "../support/applicationUrl.js";
import { discoverCandidatePrerequisites } from "../support/candidatePrerequisites.js";
import {
  listRecruitmentRecords, requireLocalRecruitmentTarget, TemporaryRecruitmentRecords
} from "../support/recruitmentRecords.js";
import { buildCandidateCase } from "../../utils/recruitmentData.js";

const contract = {
  "CAN-01": "saved",
  "CAN-02": "saved",
  "CAN-03": "required",
  "CAN-04": "required",
  "CAN-05": "required",
  "CAN-06": "invalidEmail",
  "CAN-07": "matchingRecords",
  "CAN-08": "matchingRecords",
  "CAN-09": "matchingRecords",
  "CAN-10": "noMatch",
  "CAN-11": "detailsMatch",
  "CAN-12": "updated",
  "CAN-13": "persisted",
  "CAN-14": "uploaded",
  "CAN-15": "fileRejected",
  "CAN-16": "boundaryValidated"
};

const invalidCases = [
  ["CAN-03", "Missing First Name", "firstName", "Required"],
  ["CAN-04", "Missing Last Name", "lastName", "Required"],
  ["CAN-05", "Missing Email", "email", "Required"],
  ["CAN-06", "Invalid Email", "email", "Expected format: admin@example.com"]
];

describe("Candidate Management", { screenshotOnRunFailure: false }, () => {
  const page = new CandidatePage();
  const recruitment = new RecruitmentPage();
  let workbook;
  let known;
  let records;
  let observed;
  let recorded;

  function login() {
    return cy.session("local recruitment administrator", () => cy.loginAsAdmin(), {
      validate() {
        return cy.request({
          url: applicationUrl("web/index.php/recruitment/viewCandidates").href,
          followRedirect: false, log: false
        }).its("status").should("equal", 200);
      }
    });
  }

  before(() => {
    requireLocalRecruitmentTarget();
    cy.requireRecordChanges();
    cy.task("readExcel", "cypress/fixtures/candidates.xlsx", { log: false }).then((rows) => {
      const ids = rows.map(({ caseId }) => caseId);
      expect(new Set(ids).size, "unique Excel case IDs").to.equal(ids.length);
      expect(ids, "all documented candidate cases").to.have.members(Object.keys(contract));
      for (const row of rows) {
        expect(row.expectedOutcome, `${row.caseId} outcome`).to.equal(contract[row.caseId]);
        for (const field of ["firstName", "lastName", "email", "vacancy", "status", "document", "updatedEmail"]) {
          expect(row[field], `${row.caseId} ${field} cell`).to.be.a("string");
        }
      }
      workbook = new Map(rows.map((row) => [row.caseId, row]));
    });
    login();
    page.open();
    recruitment.verifyNavigationTabs();
    discoverCandidatePrerequisites().then((result) => { known = result; });
  });

  beforeEach(() => {
    records = new TemporaryRecruitmentRecords();
    observed = [];
    recorded = new Set();
    cy.requireRecordChanges();
    login();
  });

  afterEach(() => {
    if (!records) return;
    // Capture a successful create even when a later assertion or upload failed.
    return cy.wrap(observed, { log: false }).each(({ interception, data }) => {
      if (!recorded.has(interception.response.body.data.id)) {
        return records.recordCandidateCreation(interception, data);
      }
    }).then(() => records.cleanup());
  });

  function withData(caseId, exercise, length) {
    return cy.task("recruitmentRunId", null, { log: false }).then((runId) =>
      exercise(buildCandidateCase(workbook.get(caseId), runId, length))
    );
  }

  function observeSave(data) {
    page.watchCreation((interception) => observed.push({ interception, data }));
  }

  function add(data, { document, checkMandatoryOnly = false } = {}) {
    page.openAdd();
    page.fill(data);
    if (checkMandatoryOnly) {
      page.nameInput(page.form(), "middleName").should("have.value", "");
      page.field(page.form(), "Vacancy").find(".oxd-select-text").should("contain.text", "-- Select --");
      page.field(page.form(), "Contact Number").find("input").should("have.value", "");
      page.form().find('input[type="file"]').should("have.value", "");
    }
    if (document) page.upload(document);
    observeSave(data);
    page.save(page.form());
    return cy.wait("@candidateCreation").then((interception) =>
      records.recordCandidateCreation(interception, data).then((record) => {
        recorded.add(record.id);
        return page.expectProfileRoute(record.id).then(() => record);
      })
    );
  }

  function expectAbsent(data) {
    const matchesAttempt = ({ email, lastName }) =>
      (data.email && data.email.includes("+") && email === data.email) ||
      (data.lastName && lastName === data.lastName);

    cy.get("@candidateCreation.all").should((requests) => {
      expect(requests.some(({ request }) => matchesAttempt(request.body)), "write request for this attempt")
        .to.equal(false);
    });
    return page.list().then((candidates) => {
      expect(candidates.some(matchesAttempt), "candidate with this submission's identity exists").to.equal(false);
    });
  }

  function fullName(data) {
    return `${data.firstName} ${data.lastName}`;
  }

  function searchByName(data, id) {
    page.open();
    page.selectCandidateName(data.lastName, fullName(data));
    page.search({ candidateId: String(id) });
    return page.row(fullName(data)).should("be.visible");
  }

  it("CAN-01 - Add Candidate with Valid Information", () => withData("CAN-01", (data) =>
    add(data).then(({ id }) => {
      searchByName(data, id);
      page.viewCandidate(fullName(data));
      page.expectProfile(data);
      return page.get(id).then((candidate) => {
        expect(candidate).to.include({ firstName: data.firstName, lastName: data.lastName, email: data.email });
        expect(candidate.vacancy.id).to.equal(known.vacancy.id);
      });
    })
  ));

  it("CAN-02 - Add Candidate with Required Fields Only", () => withData("CAN-02", (data) =>
    add(data, { checkMandatoryOnly: true }).then(({ id }) => {
      page.openProfile(id);
      page.expectProfile(data);
      return page.get(id).then((candidate) => {
        expect(candidate).to.include({ vacancy: null, hasAttachment: false, consentToKeepData: false });
        for (const key of ["middleName", "contactNumber", "keywords", "comment"]) {
          expect(candidate[key] ?? "", `optional ${key}`).to.equal("");
        }
      });
    })
  ));

  for (const [caseId, title, field, message] of invalidCases) {
    it(`${caseId} - ${title}`, () => withData(caseId, (data) => {
      page.openAdd();
      page.fill(data);
      observeSave(data);
      page.save(page.form());
      page.expectError(field, message);
      return expectAbsent(data);
    }));
  }

  it("CAN-07 - Search Candidate by Name", () => withData("CAN-07", (data) => {
    searchByName(data, known.candidate.id);
    page.expectColumn(2, fullName(data));
  }));

  it("CAN-08 - Search Candidate by Vacancy", () => withData("CAN-08", (data) => {
    page.open();
    page.select(page.filters(), "Vacancy", data.vacancy);
    page.search({ vacancyId: String(known.vacancy.id) });
    page.row(fullName(known.candidate)).should("be.visible");
    page.expectColumn(1, data.vacancy);
  }));

  it("CAN-09 - Filter Candidates by Status", () => withData("CAN-09", (data) => {
    page.open();
    page.select(page.filters(), "Status", data.status);
    page.search({ status: String(known.candidate.status.id) });
    page.row(fullName(known.candidate)).should("be.visible");
    page.expectColumn(5, data.status);
  }));

  it("CAN-10 - Search Nonexistent Candidate", () => withData("CAN-10", (data) => {
    const query = fullName(data);
    page.open();
    cy.intercept({
      method: "GET", pathname: "**/api/v2/recruitment/candidates", query: { candidateName: query }
    }).as("unknownCandidate");
    page.typeCandidateName(query);
    cy.wait("@unknownCandidate").its("response.body.data").should("deep.equal", []);
    cy.contains(".oxd-autocomplete-dropdown", "No Records Found").should("be.visible");
  }));

  it("CAN-11 - View Candidate Details", () => withData("CAN-11", (data) => {
    searchByName(data, known.candidate.id);
    page.viewCandidate(fullName(data));
    page.expectProfile(data);
  }));

  function update(data, reopen) {
    page.open();
    return records.create("candidate", {
      firstName: data.firstName, lastName: data.lastName, email: data.email
    }).then(({ id }) => {
      page.openProfile(id);
      page.expectProfile(data);
      page.updateEmail(id, data.updatedEmail);
      if (reopen) {
        searchByName(data, id);
        page.viewCandidate(fullName(data));
        page.expectProfile({ ...data, email: data.updatedEmail });
      }
      return page.get(id).its("email").should("equal", data.updatedEmail);
    });
  }

  it("CAN-12 - Update Candidate Information", () => withData("CAN-12", (data) => update(data, false)));

  it("CAN-13 - Candidate Data Persistence", () => withData("CAN-13", (data) => update(data, true)));

  it("CAN-14 - Upload Valid Application Document", () => withData("CAN-14", (data) => {
    page.watchNewAttachment();
    return add(data, { document: data.document }).then(({ id }) => {
      const filename = data.document.split("/").at(-1);
      cy.wait("@candidateAttachment").then(({ request, response }) => {
        expect(request.body.candidateId).to.equal(id);
        expect(response.statusCode).to.be.within(200, 299);
      });
      page.openProfile(id);
      page.expectResume(filename);
      page.get(id).its("hasAttachment").should("equal", true);
      return cy.fixture(data.document, "binary", { log: false }).then((fixture) =>
        page.downloadResume(id).then((download) => {
          expect(download.status).to.equal(200);
          expect(download.headers["content-type"]).to.include("application/pdf");
          expect(download.headers["content-disposition"]).to.include(filename);
          expect(download.body === fixture, "download matches the synthetic PDF fixture").to.equal(true);
        })
      );
    });
  }));

  it("CAN-15 - Upload Unsupported Document Type", () => withData("CAN-15", (data) => {
    page.openAdd();
    page.fill(data);
    page.watchNewAttachment();
    observeSave(data);
    page.upload(data.document);
    page.save(page.form());
    page.expectResumeError("File type not allowed");
    cy.get("@candidateAttachment.all").should("have.length", 0);
    return expectAbsent(data);
  }));

  it("CAN-16 - Candidate Field Length Boundary", () =>
    withData("CAN-16", (data) => add(data).then(({ id }) => {
      expect(data.firstName.length).to.equal(30);
      page.get(id).its("firstName").should("equal", data.firstName);
    })).then(() => withData("CAN-16", (data) => {
      expect(data.firstName.length).to.equal(31);
      page.openAdd();
      page.fill(data);
      page.nameInput(page.form(), "firstName").should("have.value", data.firstName);
      observeSave(data);
      page.save(page.form());
      page.expectError("firstName", "Should not exceed 30 characters");
      return expectAbsent(data);
    }, 31))
  );
});
