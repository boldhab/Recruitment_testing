import CandidatePage from "../pages/CandidatePage.js";
import RecruitmentPage from "../pages/RecruitmentPage.js";
import { applicationUrl } from "../support/applicationUrl.js";
import { discoverCandidatePrerequisites } from "../support/candidatePrerequisites.js";
import {
  requireLocalRecruitmentTarget, TemporaryRecruitmentRecords
} from "../support/recruitmentRecords.js";
import { buildWorkflowCase, indexWorkflowCases } from "../../utils/recruitmentWorkflowData.js";

const transitionRules = {
  "Application Initiated": {
    allowed: ["Reject", "Shortlist"],
    disallowed: ["Schedule Interview", "Mark Interview Passed", "Mark Interview Failed", "Offer Job"]
  },
  Shortlisted: {
    allowed: ["Reject", "Schedule Interview"],
    disallowed: ["Shortlist", "Mark Interview Passed", "Mark Interview Failed", "Offer Job"]
  },
  "Interview Scheduled": {
    allowed: ["Reject", "Mark Interview Failed", "Mark Interview Passed"],
    disallowed: ["Shortlist", "Schedule Interview", "Offer Job"]
  },
  "Interview Passed": {
    allowed: ["Reject", "Schedule Interview", "Offer Job"],
    disallowed: ["Shortlist", "Mark Interview Passed", "Mark Interview Failed"]
  },
  "Interview Failed": {
    allowed: ["Reject"],
    disallowed: ["Shortlist", "Schedule Interview", "Mark Interview Passed", "Mark Interview Failed", "Offer Job"]
  },
  Rejected: {
    allowed: [],
    disallowed: ["Shortlist", "Schedule Interview", "Mark Interview Passed", "Mark Interview Failed", "Offer Job", "Reject"]
  }
};

describe("Recruitment Workflow", { screenshotOnRunFailure: false }, () => {
  const page = new CandidatePage();
  const recruitment = new RecruitmentPage();
  let cases;
  let known;
  let records;

  function login() {
    return cy.session("local recruitment workflow administrator", () => cy.loginAsAdmin(), {
      validate() {
        return cy.request({
          url: applicationUrl("web/index.php/recruitment/viewCandidates").href,
          followRedirect: false,
          log: false
        }).its("status").should("equal", 200);
      }
    });
  }

  before(() => {
    requireLocalRecruitmentTarget();
    cy.requireRecordChanges();
    cy.task("readExcel", "cypress/fixtures/recruitment-workflow.xlsx", { log: false })
      .then((rows) => { cases = indexWorkflowCases(rows); });
    login();
    page.open();
    recruitment.verifyNavigationTabs();
    discoverCandidatePrerequisites().then((result) => { known = result; });
  });

  beforeEach(() => {
    records = new TemporaryRecruitmentRecords();
    cy.requireRecordChanges();
    login();
  });

  afterEach(function () {
    const test = this.currentTest;
    const writeFailure = test?.state === "failed"
      ? cy.writeFile(
        `${Cypress.config("reporterOptions").reportDir}/${test.title.split(" ")[0]}-failure.json`,
        { title: test.title, error: test.err?.message ?? "Test failed" },
        { log: false }
      )
      : cy.wrap(null, { log: false });
    return writeFailure.then(() => records?.cleanup());
  });

  function withData(caseId, exercise) {
    return cy.task("recruitmentRunId", null, { log: false })
      .then((runId) => exercise(buildWorkflowCase(cases.get(caseId), known, runId)));
  }

  function fullName(data) {
    return `${data.firstName} ${data.lastName}`;
  }

  function createCandidate(data) {
    page.open();
    return records.create("candidate", {
      firstName: data.firstName,
      lastName: data.lastName,
      email: data.email,
      vacancyId: known.vacancy.id
    });
  }

  function locateAndOpenCandidate(data, id, expectedListStatus) {
    page.open();
    page.selectCandidateName(data.lastName, fullName(data));
    page.search({ candidateId: String(id) });
    page.row(fullName(data)).should("be.visible");
    if (expectedListStatus) {
      page.expectColumn(5, expectedListStatus);
    }
    page.viewCandidate(fullName(data));
    return page.expectProfileRoute(id);
  }

  function verifyPersistedStatus(data, id, expectedStatus) {
    locateAndOpenCandidate(data, id, expectedStatus);
    page.expectStageStatus(expectedStatus);
    return page.get(id).then((stored) => {
      expect(stored?.status?.label, "stored API status").to.equal(expectedStatus);
      return stored;
    });
  }

  function verifyInterviewDetails(id, data) {
    page.expectHistoryEntry(new RegExp(
      `scheduled\\s+${Cypress._.escapeRegExp(data.interviewTitle)}\\s+on\\s+${data.interviewDate}`
    ));
    return page.history(id).then((entries) => {
      const scheduled = entries.find((entry) => entry.action?.label === "Interview Scheduled");
      expect(scheduled, "scheduled interview history entry").to.exist;
      expect(scheduled.interview.name).to.equal(data.interviewTitle);
      expect(scheduled.interview.date).to.equal(data.interviewDate);
      expect(scheduled.interview.time).to.equal(data.apiInterviewTime);
      expect(scheduled.interview.interviewers.map((item) => item.empNumber)).to.deep.equal([known.manager.empNumber]);
      return scheduled.interview;
    });
  }

  function verifyTransitionMatrix(id, statusLabel) {
    const rule = transitionRules[statusLabel];
    page.expectStageStatus(statusLabel);
    page.expectStageActions(rule.allowed, rule.disallowed);
    return page.allowedActions(id).then((actions) => {
      const labels = actions.map((item) => item.label);
      expect(labels, `${statusLabel} allowed API actions`).to.have.members(rule.allowed);
      expect(labels, `${statusLabel} allowed API action count`).to.have.length(rule.allowed.length);
      return labels;
    });
  }

  function evidence(caseId, details) {
    return cy.writeFile(
      `${Cypress.config("reporterOptions").reportDir}/${caseId}.json`,
      details,
      { log: false }
    );
  }

  it("REC-01 - Shortlist Candidate", () => withData("REC-01", (data) =>
    createCandidate(data).then(({ id }) => {
      locateAndOpenCandidate(data, id, data.initialStatus);
      page.expectStageStatus(data.initialStatus);
      page.expectStageActions(transitionRules[data.initialStatus].allowed);

      page.openWorkflowAction(data.actionLabel);
      page.submitActionNote(id, {
        heading: "Shortlist Candidate",
        currentStatus: data.initialStatus,
        note: data.notes,
        actionPath: "shortlist"
      });

      page.expectStageStatus(data.expectedStatus);
      page.expectHistoryEntry(new RegExp(`Shortlisted\\s+for\\s+${Cypress._.escapeRegExp(data.vacancy)}`));

      return verifyPersistedStatus(data, id, data.expectedStatus).then(() =>
        evidence(data.caseId, {
          candidateId: id,
          initialStatus: data.initialStatus,
          action: data.actionLabel,
          resultingStatus: data.expectedStatus,
          persisted: true
        })
      );
    })
  ));

  it("REC-02 - Schedule Interview", () => withData("REC-02", (data) =>
    createCandidate(data).then(({ id }) =>
      records.shortlistCandidate(id, "Precondition shortlist").then(() => {
        locateAndOpenCandidate(data, id, data.initialStatus);
        page.expectStageStatus(data.initialStatus);
        page.expectStageActions(transitionRules[data.initialStatus].allowed);

        page.openWorkflowAction(data.actionLabel);
        return page.scheduleInterview(id, {
          interviewTitle: data.interviewTitle,
          interviewer: data.interviewer,
          interviewDate: data.interviewDate,
          interviewTime: data.interviewTime,
          notes: data.notes,
          currentStatus: data.initialStatus
        }).then((scheduled) => {
          page.expectStageStatus(data.expectedStatus);
          verifyInterviewDetails(id, data);

          return verifyPersistedStatus(data, id, data.expectedStatus).then(() =>
            verifyInterviewDetails(id, data).then(() =>
              evidence(data.caseId, {
                candidateId: id,
                interviewId: scheduled.data.id,
                interviewTitle: scheduled.data.name,
                interviewDate: scheduled.data.interviewDate,
                interviewTime: scheduled.data.interviewTime,
                initialStatus: data.initialStatus,
                resultingStatus: data.expectedStatus,
                persisted: true
              })
            )
          );
        });
      })
    )
  ));

  it("REC-03 - Reject Candidate", () => withData("REC-03", (data) =>
    createCandidate(data).then(({ id }) => {
      locateAndOpenCandidate(data, id, data.initialStatus);
      page.expectStageStatus(data.initialStatus);
      page.expectStageActions(transitionRules[data.initialStatus].allowed);

      page.openWorkflowAction(data.actionLabel);
      page.submitActionNote(id, {
        heading: "Reject Candidate",
        currentStatus: data.initialStatus,
        note: data.notes,
        actionPath: "reject"
      });

      page.expectStageStatus(data.expectedStatus);
      page.expectStageActions([]);
      page.expectHistoryEntry(/rejected/i);

      return verifyPersistedStatus(data, id, data.expectedStatus).then(() =>
        evidence(data.caseId, {
          candidateId: id,
          initialStatus: data.initialStatus,
          action: data.actionLabel,
          resultingStatus: data.expectedStatus,
          persisted: true
        })
      );
    })
  ));

  it("REC-04 - Mark Interview as Passed", () => withData("REC-04", (data) =>
    createCandidate(data).then(({ id }) =>
      records.shortlistCandidate(id, "Precondition shortlist").then(() =>
        records.scheduleCandidateInterview(id, {
          interviewName: data.interviewTitle,
          interviewDate: data.interviewDate,
          interviewTime: data.apiInterviewTime,
          note: "Precondition scheduled interview",
          interviewerEmpNumbers: [known.manager.empNumber]
        }).then((interview) => {
          locateAndOpenCandidate(data, id, data.initialStatus);
          page.expectStageStatus(data.initialStatus);
          verifyInterviewDetails(id, data);
          page.expectStageActions(transitionRules[data.initialStatus].allowed);

          page.openWorkflowAction(data.actionLabel);
          page.submitActionNote(id, {
            heading: "Mark Interview Passed",
            currentStatus: data.initialStatus,
            note: data.notes,
            actionPath: `interviews/${interview.id}/pass`
          });

          page.expectStageStatus(data.expectedStatus);
          page.expectHistoryEntry(new RegExp(`marked\\s+${Cypress._.escapeRegExp(data.interviewTitle)}\\s+as\\s+passed`));

          return verifyPersistedStatus(data, id, data.expectedStatus).then(() =>
            verifyTransitionMatrix(id, data.expectedStatus).then((allowedAfterPass) =>
              evidence(data.caseId, {
                candidateId: id,
                interviewId: interview.id,
                initialStatus: data.initialStatus,
                action: data.actionLabel,
                resultingStatus: data.expectedStatus,
                allowedAfterPass,
                persisted: true
              })
            )
          );
        })
      )
    )
  ));

  it("REC-05 - Mark Interview as Failed", () => withData("REC-05", (data) =>
    createCandidate(data).then(({ id }) =>
      records.shortlistCandidate(id, "Precondition shortlist").then(() =>
        records.scheduleCandidateInterview(id, {
          interviewName: data.interviewTitle,
          interviewDate: data.interviewDate,
          interviewTime: data.apiInterviewTime,
          note: "Precondition scheduled interview",
          interviewerEmpNumbers: [known.manager.empNumber]
        }).then((interview) => {
          locateAndOpenCandidate(data, id, data.initialStatus);
          page.expectStageStatus(data.initialStatus);
          verifyInterviewDetails(id, data);
          page.expectStageActions(transitionRules[data.initialStatus].allowed);

          page.openWorkflowAction(data.actionLabel);
          page.submitActionNote(id, {
            heading: "Mark Interview Failed",
            currentStatus: data.initialStatus,
            note: data.notes,
            actionPath: `interviews/${interview.id}/fail`
          });

          page.expectStageStatus(data.expectedStatus);
          page.expectHistoryEntry(new RegExp(`marked\\s+${Cypress._.escapeRegExp(data.interviewTitle)}\\s+as\\s+failed`));

          return verifyPersistedStatus(data, id, data.expectedStatus).then(() =>
            verifyTransitionMatrix(id, data.expectedStatus).then((allowedAfterFail) =>
              evidence(data.caseId, {
                candidateId: id,
                interviewId: interview.id,
                initialStatus: data.initialStatus,
                action: data.actionLabel,
                resultingStatus: data.expectedStatus,
                allowedAfterFail,
                persisted: true
              })
            )
          );
        })
      )
    )
  ));

  it("REC-06 - Verify Supported Status Transition Rules", () => withData("REC-06", (data) =>
    createCandidate(data).then(({ id }) => {
      const observedTransitions = {};
      locateAndOpenCandidate(data, id, data.initialStatus);

      // Step 1 & 2: Inspect initial status, confirm disallowed actions are unavailable, and status stays unchanged.
      return verifyTransitionMatrix(id, "Application Initiated").then((initialAllowed) => {
        observedTransitions["Application Initiated"] = initialAllowed;
        return page.get(id).its("status.label").should("equal", data.expectedStatus);
      }).then(() => {
        // Verify remaining supported workflow stage transitions through the UI.
        page.openWorkflowAction("Shortlist");
        page.submitActionNote(id, {
          heading: "Shortlist Candidate",
          currentStatus: "Application Initiated",
          note: data.notes,
          actionPath: "shortlist"
        });
        return verifyTransitionMatrix(id, "Shortlisted");
      }).then((shortlistedAllowed) => {
        observedTransitions.Shortlisted = shortlistedAllowed;
        page.openWorkflowAction("Schedule Interview");
        return page.scheduleInterview(id, {
          interviewTitle: data.interviewTitle,
          interviewer: data.interviewer,
          interviewDate: data.interviewDate,
          interviewTime: data.interviewTime,
          notes: data.notes,
          currentStatus: "Shortlisted"
        });
      }).then((scheduled) =>
        verifyTransitionMatrix(id, "Interview Scheduled").then((scheduledAllowed) => {
          observedTransitions["Interview Scheduled"] = scheduledAllowed;
          page.openWorkflowAction("Mark Interview Failed");
          page.submitActionNote(id, {
            heading: "Mark Interview Failed",
            currentStatus: "Interview Scheduled",
            note: data.notes,
            actionPath: `interviews/${scheduled.data.id}/fail`
          });
          return verifyTransitionMatrix(id, "Interview Failed");
        })
      ).then((failedAllowed) => {
        observedTransitions["Interview Failed"] = failedAllowed;
        page.openWorkflowAction("Reject");
        page.submitActionNote(id, {
          heading: "Reject Candidate",
          currentStatus: "Interview Failed",
          note: data.notes,
          actionPath: "reject"
        });
        return verifyTransitionMatrix(id, "Rejected");
      }).then((rejectedAllowed) => {
        observedTransitions.Rejected = rejectedAllowed;
        return evidence(data.caseId, {
          candidateId: id,
          initialStatusUnchanged: data.expectedStatus,
          observedTransitions
        });
      });
    })
  ));
});
