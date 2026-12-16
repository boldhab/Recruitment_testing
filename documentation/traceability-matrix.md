# Requirement Traceability Matrix

This matrix mirrors [traceability-matrix.xlsx](traceability-matrix.xlsx) and maps all 20 documented requirements across Authentication, Candidate Management, Vacancy Management, and Recruitment Workflow to their 40 automated Cypress test cases.

## Requirement Coverage

| Requirement ID | Specification | Planned Cases | Mapped Cases | Design Coverage |
| --- | --- | --- | --- | --- |
| REQ-AUTH-01 | Authentication Requirements | 1 | 1 | 1 |
| REQ-AUTH-02 | Authentication Requirements | 2 | 2 | 1 |
| REQ-AUTH-03 | Authentication Requirements | 1 | 1 | 1 |
| REQ-AUTH-04 | Authentication Requirements | 1 | 1 | 1 |
| REQ-AUTH-05 | Authentication Requirements | 1 | 1 | 1 |
| REQ-CAN-01 | Candidate Management Requirements | 2 | 2 | 1 |
| REQ-CAN-02 | Candidate Management Requirements | 5 | 5 | 1 |
| REQ-CAN-03 | Candidate Management Requirements | 3 | 3 | 1 |
| REQ-CAN-04 | Candidate Management Requirements | 1 | 1 | 1 |
| REQ-CAN-05 | Candidate Management Requirements | 1 | 1 | 1 |
| REQ-CAN-06 | Candidate Management Requirements | 2 | 2 | 1 |
| REQ-CAN-07 | Candidate Management Requirements | 2 | 2 | 1 |
| REQ-REC-01 | Recruitment Workflow Requirements | 1 | 1 | 1 |
| REQ-REC-02 | Recruitment Workflow Requirements | 5 | 5 | 1 |
| REQ-VAC-01 | Vacancy Management Requirements | 2 | 2 | 1 |
| REQ-VAC-02 | Vacancy Management Requirements | 4 | 4 | 1 |
| REQ-VAC-03 | Vacancy Management Requirements | 1 | 1 | 1 |
| REQ-VAC-04 | Vacancy Management Requirements | 2 | 2 | 1 |
| REQ-VAC-05 | Vacancy Management Requirements | 2 | 2 | 1 |
| REQ-VAC-06 | Vacancy Management Requirements | 1 | 1 | 1 |

## Case Traceability

| Requirement ID | Specification | Case ID | Test Case | Planned Script | Automation Status | Execution Status | Implementation Reference |
| --- | --- | --- | --- | --- | --- | --- | --- |
| REQ-AUTH-01 | Authentication Requirements | AUTH-01 | Valid Login | `cypress/e2e/authentication.cy.js` | Implemented | Passed | `cypress/e2e/authentication.cy.js — AUTH-01` |
| REQ-AUTH-02 | Authentication Requirements | AUTH-02 | Invalid Username | `cypress/e2e/authentication.cy.js` | Implemented | Passed | `cypress/e2e/authentication.cy.js — AUTH-02` |
| REQ-AUTH-02 | Authentication Requirements | AUTH-03 | Invalid Password | `cypress/e2e/authentication.cy.js` | Implemented | Passed | `cypress/e2e/authentication.cy.js — AUTH-03` |
| REQ-AUTH-03 | Authentication Requirements | AUTH-04 | Empty Credentials | `cypress/e2e/authentication.cy.js` | Implemented | Passed | `cypress/e2e/authentication.cy.js — AUTH-04` |
| REQ-AUTH-04 | Authentication Requirements | AUTH-05 | Unauthorized Access | `cypress/e2e/authentication.cy.js` | Implemented | Passed | `cypress/e2e/authentication.cy.js — AUTH-05` |
| REQ-AUTH-05 | Authentication Requirements | AUTH-06 | Successful Logout | `cypress/e2e/authentication.cy.js` | Implemented | Passed | `cypress/e2e/authentication.cy.js — AUTH-06` |
| REQ-CAN-01 | Candidate Management Requirements | CAN-01 | Add Candidate with Valid Information | `cypress/e2e/candidates.cy.js` | Implemented | Passed | `cypress/e2e/candidates.cy.js — CAN-01` |
| REQ-CAN-01 | Candidate Management Requirements | CAN-02 | Add Candidate with Required Fields Only | `cypress/e2e/candidates.cy.js` | Implemented | Passed | `cypress/e2e/candidates.cy.js — CAN-02` |
| REQ-CAN-02 | Candidate Management Requirements | CAN-03 | Missing First Name | `cypress/e2e/candidates.cy.js` | Implemented | Passed | `cypress/e2e/candidates.cy.js — CAN-03` |
| REQ-CAN-02 | Candidate Management Requirements | CAN-04 | Missing Last Name | `cypress/e2e/candidates.cy.js` | Implemented | Passed | `cypress/e2e/candidates.cy.js — CAN-04` |
| REQ-CAN-02 | Candidate Management Requirements | CAN-05 | Missing Email | `cypress/e2e/candidates.cy.js` | Implemented | Passed | `cypress/e2e/candidates.cy.js — CAN-05` |
| REQ-CAN-02 | Candidate Management Requirements | CAN-06 | Invalid Email | `cypress/e2e/candidates.cy.js` | Implemented | Passed | `cypress/e2e/candidates.cy.js — CAN-06` |
| REQ-CAN-03 | Candidate Management Requirements | CAN-07 | Search Candidate by Name | `cypress/e2e/candidates.cy.js` | Implemented | Passed | `cypress/e2e/candidates.cy.js — CAN-07` |
| REQ-CAN-03 | Candidate Management Requirements | CAN-08 | Search Candidate by Vacancy | `cypress/e2e/candidates.cy.js` | Implemented | Passed | `cypress/e2e/candidates.cy.js — CAN-08` |
| REQ-CAN-04 | Candidate Management Requirements | CAN-09 | Filter Candidates by Status | `cypress/e2e/candidates.cy.js` | Implemented | Passed | `cypress/e2e/candidates.cy.js — CAN-09` |
| REQ-CAN-03 | Candidate Management Requirements | CAN-10 | Search Nonexistent Candidate | `cypress/e2e/candidates.cy.js` | Implemented | Passed | `cypress/e2e/candidates.cy.js — CAN-10` |
| REQ-CAN-05 | Candidate Management Requirements | CAN-11 | View Candidate Details | `cypress/e2e/candidates.cy.js` | Implemented | Passed | `cypress/e2e/candidates.cy.js — CAN-11` |
| REQ-CAN-06 | Candidate Management Requirements | CAN-12 | Update Candidate Information | `cypress/e2e/candidates.cy.js` | Implemented | Passed | `cypress/e2e/candidates.cy.js — CAN-12` |
| REQ-CAN-06 | Candidate Management Requirements | CAN-13 | Candidate Data Persistence | `cypress/e2e/candidates.cy.js` | Implemented | Passed | `cypress/e2e/candidates.cy.js — CAN-13` |
| REQ-CAN-07 | Candidate Management Requirements | CAN-14 | Upload Valid Application Document | `cypress/e2e/candidates.cy.js` | Implemented | Passed | `cypress/e2e/candidates.cy.js — CAN-14` |
| REQ-CAN-07 | Candidate Management Requirements | CAN-15 | Upload Unsupported Document Type | `cypress/e2e/candidates.cy.js` | Implemented | Passed | `cypress/e2e/candidates.cy.js — CAN-15` |
| REQ-CAN-02 | Candidate Management Requirements | CAN-16 | Candidate Field Length Boundary | `cypress/e2e/candidates.cy.js` | Implemented | Passed | `cypress/e2e/candidates.cy.js — CAN-16` |
| REQ-VAC-01 | Vacancy Management Requirements | VAC-01 | Create Valid Vacancy | `cypress/e2e/vacancies.cy.js` | Implemented | Passed | `cypress/e2e/vacancies.cy.js — VAC-01` |
| REQ-VAC-01 | Vacancy Management Requirements | VAC-02 | Create Vacancy with Required Fields Only | `cypress/e2e/vacancies.cy.js` | Implemented | Passed | `cypress/e2e/vacancies.cy.js — VAC-02` |
| REQ-VAC-02 | Vacancy Management Requirements | VAC-03 | Missing Vacancy Name | `cypress/e2e/vacancies.cy.js` | Implemented | Passed | `cypress/e2e/vacancies.cy.js — VAC-03` |
| REQ-VAC-02 | Vacancy Management Requirements | VAC-04 | Missing Job Title | `cypress/e2e/vacancies.cy.js` | Implemented | Passed | `cypress/e2e/vacancies.cy.js — VAC-04` |
| REQ-VAC-02 | Vacancy Management Requirements | VAC-05 | Missing Hiring Manager | `cypress/e2e/vacancies.cy.js` | Implemented | Passed | `cypress/e2e/vacancies.cy.js — VAC-05` |
| REQ-VAC-02 | Vacancy Management Requirements | VAC-06 | Invalid Position Count | `cypress/e2e/vacancies.cy.js` | Implemented | Passed | `cypress/e2e/vacancies.cy.js — VAC-06` |
| REQ-VAC-03 | Vacancy Management Requirements | VAC-07 | Search Vacancy | `cypress/e2e/vacancies.cy.js` | Implemented | Passed | `cypress/e2e/vacancies.cy.js — VAC-07` |
| REQ-VAC-04 | Vacancy Management Requirements | VAC-08 | Edit Vacancy | `cypress/e2e/vacancies.cy.js` | Implemented | Passed | `cypress/e2e/vacancies.cy.js — VAC-08` |
| REQ-VAC-04 | Vacancy Management Requirements | VAC-09 | Vacancy Data Persistence | `cypress/e2e/vacancies.cy.js` | Implemented | Passed | `cypress/e2e/vacancies.cy.js — VAC-09` |
| REQ-VAC-05 | Vacancy Management Requirements | VAC-10 | Activate Vacancy | `cypress/e2e/vacancies.cy.js` | Implemented | Passed | `cypress/e2e/vacancies.cy.js — VAC-10` |
| REQ-VAC-05 | Vacancy Management Requirements | VAC-11 | Deactivate Vacancy | `cypress/e2e/vacancies.cy.js` | Implemented | Passed | `cypress/e2e/vacancies.cy.js — VAC-11` |
| REQ-VAC-06 | Vacancy Management Requirements | VAC-12 | Delete Test-Owned Vacancy | `cypress/e2e/vacancies.cy.js` | Implemented | Passed | `cypress/e2e/vacancies.cy.js — VAC-12` |
| REQ-REC-01 | Recruitment Workflow Requirements | REC-01 | Shortlist Candidate | `cypress/e2e/recruitment-workflow.cy.js` | Implemented | Passed | `cypress/e2e/recruitment-workflow.cy.js — REC-01` |
| REQ-REC-02 | Recruitment Workflow Requirements | REC-02 | Schedule Interview | `cypress/e2e/recruitment-workflow.cy.js` | Implemented | Passed | `cypress/e2e/recruitment-workflow.cy.js — REC-02` |
| REQ-REC-02 | Recruitment Workflow Requirements | REC-03 | Reject Candidate | `cypress/e2e/recruitment-workflow.cy.js` | Implemented | Passed | `cypress/e2e/recruitment-workflow.cy.js — REC-03` |
| REQ-REC-02 | Recruitment Workflow Requirements | REC-04 | Mark Interview as Passed | `cypress/e2e/recruitment-workflow.cy.js` | Implemented | Passed | `cypress/e2e/recruitment-workflow.cy.js — REC-04` |
| REQ-REC-02 | Recruitment Workflow Requirements | REC-05 | Mark Interview as Failed | `cypress/e2e/recruitment-workflow.cy.js` | Implemented | Passed | `cypress/e2e/recruitment-workflow.cy.js — REC-05` |
| REQ-REC-02 | Recruitment Workflow Requirements | REC-06 | Verify Supported Status Transition Rules | `cypress/e2e/recruitment-workflow.cy.js` | Implemented | Passed | `cypress/e2e/recruitment-workflow.cy.js — REC-06` |
