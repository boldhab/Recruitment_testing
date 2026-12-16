import DashboardPage from "../pages/DashboardPage.js";
import {
  ensurePrerequisite, getRecruitmentRecord, listRecruitmentRecords, requireLocalRecruitmentTarget
} from "../support/recruitmentRecords.js";
import { prerequisites } from "../../utils/recruitmentData.js";

describe("Task 04A local recruitment prerequisites", { screenshotOnRunFailure: false }, () => {
  it("reuses exact prerequisites or creates the approved synthetic records", () => {
    const { jobTitle, employee, vacancy, candidate, status } = prerequisites;
    const dashboard = new DashboardPage();
    const ids = {};

    requireLocalRecruitmentTarget();
    cy.requireRecordChanges();
    cy.loginAsAdmin();
    dashboard.openRecruitment();

    listRecruitmentRecords("jobTitle", { activeOnly: true }).then((activeTitles) => {
      return ensurePrerequisite("jobTitle", {
        filters: { activeOnly: false },
        identity: { title: jobTitle },
        values: { title: jobTitle },
        matches: (record) => activeTitles.some(({ id }) => id === record.id)
      });
    }).then((title) => {
      ids.jobTitle = title.id;
      return ensurePrerequisite("employee", {
        filters: { employeeId: employee.employeeId, includeEmployees: "currentAndPast" },
        identity: { employeeId: employee.employeeId },
        values: employee,
        matches: (record) => record.firstName === employee.firstName &&
          record.lastName === employee.lastName && record.terminationId === null
      }).then((manager) => {
        ids.employee = manager.empNumber;
        return ensurePrerequisite("vacancy", {
          filters: { name: vacancy.name, model: "detailed" },
          identity: { name: vacancy.name },
          values: { ...vacancy, jobTitleId: title.id, employeeId: manager.empNumber },
          matches: (record) => record.status === vacancy.status &&
            record.isPublished === vacancy.isPublished &&
            record.numOfPositions === vacancy.numOfPositions &&
            record.description === vacancy.description &&
            record.jobTitle?.id === title.id && record.hiringManager?.id === manager.empNumber
        });
      });
    }).then(({ id: vacancyId }) => {
      ids.vacancy = vacancyId;
      return ensurePrerequisite("candidate", {
        filters: { model: "detailed" },
        identity: { firstName: candidate.firstName, lastName: candidate.lastName },
        values: { ...candidate, vacancyId },
        uniqueEmail: candidate.email,
        matches: (record) => record.email === candidate.email &&
          record.vacancy?.id === vacancyId && record.status?.label === status
      }).then(({ id }) => {
        ids.candidate = id;
        return getRecruitmentRecord("candidate", id).then((record) => {
          expect(record?.email).to.equal(candidate.email);
          expect(record?.vacancy?.id).to.equal(vacancyId);
          expect(record?.status?.label).to.equal(status);
        });
      });
    }).then(() => {
      const { reportDir } = Cypress.config("reporterOptions");
      return cy.writeFile(`${reportDir}/recruitment-prerequisites.json`, ids, { log: false });
    });
  });
});
