# OrangeHRM functional test results

## Authentication functional test results

**Execution date** December 8, 2026

**Environment** OrangeHRM Starter 5.9.1 at `http://localhost/orangehrm`, Cypress 16.5.0, headless Chrome 158.

### Implementation and data

The six independently reported tests are in [authentication.cy.js](../cypress/e2e/authentication.cy.js). The suite requires a local target with record changes disabled. A `before()` hook loads the [authentication workbook](../cypress/fixtures/authentication.xlsx) through the existing Node-side `readExcel` task and checks case IDs, duplicates, required fields, and expected outcome codes against the TestLink case contract. Cypress retrieves the configured credentials through `cy.env()`, and the existing placeholder resolver substitutes them while preserving blank cells and intentionally invalid values.

The form tests use `beforeEach()` to visit and verify the login screen. Cypress test isolation starts each test with independent browser state. The suite uses `LoginPage` for entering credentials and checking validation, and `DashboardPage` for dashboard verification and logout. Both credential entry and retrieval suppress command logging. Failure screenshots were disabled for these runs.

The TestLink export and test-case workbook specify a protected Recruitment page for AUTH-05 and AUTH-06 without naming a route. Both cases use the existing Candidates route, `/orangehrm/web/index.php/recruitment/viewCandidates`. AUTH-05 checks the server redirect and the resulting login page. AUTH-06 verifies that revisiting that route after logout requires authentication.

### Results for recording in TestLink

| Case | Requirement | Result | Actual observation |
| --- | --- | --- | --- |
| AUTH-01 | REQ-AUTH-01 | Passed | The configured credentials opened the authenticated dashboard. |
| AUTH-02 | REQ-AUTH-02 | Passed | The invalid username produced the invalid-credentials message. The protected Candidates page redirected to login. |
| AUTH-03 | REQ-AUTH-02 | Passed | The invalid password produced the invalid-credentials message. The protected Candidates page redirected to login. |
| AUTH-04 | REQ-AUTH-03 | Passed | Both fields showed Required validation. The protected Candidates page redirected to login. |
| AUTH-05 | REQ-AUTH-04 | Passed | An unauthenticated request for Candidates returned HTTP 302 and the browser landed on the login page. |
| AUTH-06 | REQ-AUTH-05 | Passed | Logout returned to the login page, and revisiting Candidates redirected to login again. |

After the dashboard readiness change below, the [authentication-only rerun](../reports/runs/2026-12-08T10-59-50-436Z-998ae3d6/index.html) recorded **6 passed**, and the [combined regression](../reports/runs/2026-12-08T11-00-31-283Z-9d5bb007/index.html) recorded **13 passed** across all seven baseline and six authentication tests. The execution data in both reports passed the credential audit. TestLink returned HTTP 200 after the regression.

The [traceability workbook](traceability-matrix.xlsx) records the implementation reference and verified local Cypress status for each case. The table above is ready for entry in TestLink. The run covers the configured local administrator account and the documented six case inputs.

### Intermittent logout failure

The [initial combined regression](../reports/runs/2026-12-08T10-57-04-940Z-9199b26d/index.html) recorded **12 passed, 1 failed**. In AUTH-06, Apache logged the logout response and six dashboard API requests returning HTTP 401 in the same second. In the installed OrangeHRM client, the 401 handler rejects without an error object, and the cache interceptor then attempts to read its `response` property. Cypress reported the resulting unhandled rejection.

`DashboardPage.verifyDashboard()` now checks that a widget body is present and retries until the dashboard loaders disappear. This lets the dashboard finish rendering before logout or navigation. The existing authentication assertions and application exception handling still apply.

## Candidate Management functional test results

**Execution date** December 9, 2026

**Environment** OrangeHRM Starter 5.9.1 at `http://localhost/orangehrm`, Cypress 16.5.0, headless Electron 150.

The [Candidate Management spec](../cypress/e2e/candidates.cy.js) registers 16 independent cases. Its startup hook reads the [Excel fixture](../cypress/fixtures/candidates.xlsx), validates all case IDs and outcome codes, and discovers the four persistent prerequisites by their exact keys. Each test resolves its own workbook row and generates a new identity where required. The existing administrator login is cached for this suite and validated by a protected Candidates request before reuse. TestLink XML and Excel inputs were preserved.

### Results for manual TestLink entry

| Case | Requirement | Expected behavior | Actual observation |
| --- | --- | --- | --- |
| CAN-01 | REQ-CAN-01 | Save a valid candidate with an active vacancy | Saved and reopened from an exact name search. Name, email and vacancy persisted. |
| CAN-02 | REQ-CAN-01 | Save with first name, last name and email only | Saved and reopened with optional values empty and the application date defaulted. |
| CAN-03 | REQ-CAN-02 | Missing first name is rejected | First Name displayed Required. No create request or matching candidate. |
| CAN-04 | REQ-CAN-02 | Missing last name is rejected | Last Name displayed Required. No create request or matching candidate. |
| CAN-05 | REQ-CAN-02 | Missing email is rejected | Email displayed Required. No create request or matching candidate. |
| CAN-06 | REQ-CAN-02 | Invalid email format is rejected | The Excel value `invalid-email` triggered the format message. No create request or matching candidate. |
| CAN-07 | REQ-CAN-03 | Search by candidate name returns the known candidate | Selected the autocomplete result. Every displayed result matched the exact name after normalizing display whitespace. |
| CAN-08 | REQ-CAN-03 | Search by vacancy returns candidates for that vacancy | The known candidate appeared and every displayed vacancy matched the selected active vacancy. |
| CAN-09 | REQ-CAN-04 | Filter by status returns candidates with that status | The known candidate appeared and every displayed status matched Application Initiated. |
| CAN-10 | REQ-CAN-03 | A nonexistent name produces no match | The exact autocomplete query returned zero candidates and the UI displayed No Records Found. This follows the TestLink case's autocomplete branch. |
| CAN-11 | REQ-CAN-05 | View the known candidate's details | Opened the search result and verified the name, email and vacancy in the read-only profile. |
| CAN-12 | REQ-CAN-06 | Update editable candidate information | Changed the independent temporary candidate's email. The saved profile and API returned the Excel-derived updated value. |
| CAN-13 | REQ-CAN-06 | Updated information persists after reopening | Updated a separate candidate, navigated away, found it by name and reopened the persisted email. |
| CAN-14 | REQ-CAN-07 | Upload and reopen a supported document | The PDF upload referenced the created candidate. The profile displayed `resume.pdf`, and the authenticated download matched the fixture bytes. |
| CAN-15 | REQ-CAN-07 | Reject an unsupported attachment | The SVG displayed File type not allowed. No upload or candidate create request occurred, and no candidate was persisted. |
| CAN-16 | REQ-CAN-02 | Accept length 30 and prevent or reject length 31 | The 30-character first name persisted. The form retained all 31 characters on the second attempt, displayed the length error, and blocked the save. The input was not truncated. |

The final candidate run passed all 16 cases. In the first focused run, two test assertions failed while checking raw display whitespace and counting requests across the two CAN-16 attempts. The corrected assertions passed. No Candidate Management product defect was confirmed. [Final candidate report](../reports/runs/2026-12-09T07-23-19-859Z-bc8c9a1d/index.html) · [Initial focused report](../reports/runs/2026-12-09T07-20-28-550Z-0c13b10f/index.html)

The live cleanup check exposed a test helper mismatch when OrangeHRM returned a string deletion ID. The corrected helper accepts the same ID in numeric or string form and verifies HTTP 404 on a read-back before logging deletion. The repeat disposable check passed. The initial probe created candidate `2`, which was absent from the successful repeat inventory. The repeat probe created and deleted candidate `3`. The first focused run created and deleted candidates `4–9`; the final candidate run created and deleted `10–15`. Email updates preserved the generated names used for cleanup. [Disposable verification](../reports/runs/2026-12-09T07-18-31-234Z-474d492e/index.html) · [Final creation audit](../reports/runs/2026-12-09T07-23-19-859Z-bc8c9a1d/recruitment-records.jsonl) · [Final deletion audit](../reports/runs/2026-12-09T07-23-19-859Z-bc8c9a1d/recruitment-deletions.jsonl)

All ten offline checks passed. [Offline Mochawesome report](../reports/runs/task04b-offline-20261209T071957Z/index.html)

The combined regression passed **29/29** across two consecutive Cypress invocations. The candidate run used the approved local mutation configuration. The separate baseline invocation disabled mutations and passed all seven baseline tests and all six authentication tests. The Chrome 158 navigation probe was stopped after 75 seconds without a completed result. The cause is unconfirmed. TestLink returned HTTP 200 after the Electron runs. [Combined Mochawesome report](../reports/runs/task04b-combined-20261209/index.html) · [Baseline and authentication report](../reports/runs/2026-12-09T07-25-11-473Z-d53febc0/index.html) · [Chrome probe log](../reports/runs/task04b-combined-20261209/chrome-navigation.log)

The initial and final inventories matched exactly for job title ID `1`, employee number `2` (employee ID `QAT04A01`), active vacancy ID `1`, and known candidate ID `1`. The known candidate was the only candidate in both inventories. All temporary candidates were removed. The [traceability workbook](traceability-matrix.xlsx) records the 16 case results and implementation references. The table above is ready for manual TestLink entry. [Initial inventory](../reports/runs/2026-12-09T07-16-47-712Z-dec00275/candidate-inventory.json) · [Final inventory](../reports/runs/2026-12-09T07-26-14-137Z-9e7b0057/candidate-inventory.json) · [Cleanup reconciliation](../reports/runs/task04b-combined-20261209/cleanup-reconciliation.json)
