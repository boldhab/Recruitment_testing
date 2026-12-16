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

## Vacancy Management functional test results

**Execution date** December 9, 2026

**Environment** OrangeHRM Starter 5.9.1 at `http://localhost/orangehrm`, Cypress 16.5.0, Electron 150 and headed Chrome 158.

The suite registers 12 independent cases. It reads the vacancy fixture through the Node-side `readExcel` task, validates the case IDs and outcome codes, resolves the three synthetic prerequisite placeholders, and preserves empty and invalid cells. VAC-08 through VAC-12 each create their own starting vacancy. All edits keep the generated name stable. VAC-02 checks the installed defaults with the optional fields untouched, including publication enabled. Other temporary vacancies are unpublished. [Vacancy spec](../cypress/e2e/vacancies.cy.js) · [Excel fixture](../cypress/fixtures/vacancies.xlsx) · [Data management](test-data-management.md#running-the-task-05-vacancy-suite)

The disposable safety run confirmed vacancy ID `2` was created, had no linked candidates, was deleted and returned HTTP 404 before the functional suite started. The initial functional run passed five cases and failed seven assertions. Six failures came from the extra space in the application's display of a manager with an empty middle name. VAC-12 failed to find the confirmation button because the test scoped it to the wrong dialog element. The corrected checks normalize display whitespace, verify the exact manager ID and target OrangeHRM's confirmation footer. Teardown removed all seven temporary vacancies from the initial run. [Disposable proof](../reports/runs/2026-12-09T08-08-16-688Z-0f1d13ff/index.html) · [Initial vacancy report](../reports/runs/2026-12-09T08-09-52-544Z-ec0c5954/index.html)

The second Electron run passed VAC-01 through VAC-11. In VAC-12, the dialog existed in the DOM, but the overlay stayed at zero opacity with the fade-entry class through the visibility timeout. Headed Electron and an Electron run with the Cypress runner UI hidden reproduced the issue. The headed Chrome probe rendered the dialog and deleted its disposable vacancy. It exposed a separate assertion issue when the test tried to find the removed cell before checking for its absence. The final assertion checks directly that the exact cell is absent. [Electron run](../reports/runs/2026-12-09T08-14-08-720Z-afcaecc9/index.html) · [Overlay diagnostic](../reports/runs/2026-12-09T08-19-13-671Z-c675add3/index.html) · [Chrome probe](../reports/runs/2026-12-09T08-20-04-553Z-5e7324ea/index.html)

### Results for manual TestLink entry

| Case | Requirement | Result | Expected behavior | Actual observation |
| --- | --- | --- | --- | --- |
| VAC-01 | REQ-VAC-01 | Passed | Save and reopen a valid vacancy | Exact search and reopening returned the generated name, job title, hiring manager, two positions, Excel description and active setting. |
| VAC-02 | REQ-VAC-01 | Passed | Save with mandatory fields and supported defaults | Name, job title and hiring manager persisted. Description and position count were empty. Active and publication both defaulted to on. |
| VAC-03 | REQ-VAC-02 | Passed | Require a vacancy name | Vacancy Name showed Required. No create request occurred and the IDs matching a blank name were unchanged. |
| VAC-04 | REQ-VAC-02 | Passed | Require a job title | Job Title showed Required. No create request or matching vacancy. |
| VAC-05 | REQ-VAC-02 | Passed | Require a hiring manager | Hiring Manager showed Required. No create request or matching vacancy. |
| VAC-06 | REQ-VAC-02 | Passed | Prevent or reject a nonnumeric count | The field accepted the Excel text `abc` and displayed Should be a numeric value on submission. There was no create request or persisted match. The documented outcome held. |
| VAC-07 | REQ-VAC-03 | Passed | Find the known vacancy by the documented search | The Vacancy filter returned exactly the persistent prerequisite ID and the matching row displayed. |
| VAC-08 | REQ-VAC-04 | Passed | Save and display a new description | The independent vacancy accepted and displayed the Excel description. Its saved API data matched. |
| VAC-09 | REQ-VAC-04 | Passed | Persist the new description after reopening | A separate vacancy retained the new description after navigating away, searching and reopening. |
| VAC-10 | REQ-VAC-05 | Passed | Switch an inactive vacancy to active | The independent vacancy began inactive. Its Active setting and stored status were true after saving and reopening. |
| VAC-11 | REQ-VAC-05 | Passed | Switch an active vacancy to inactive | The independent vacancy began active. Its Active setting was off after saving and reopening, and the Vacancy filter labeled it Closed. |
| VAC-12 | REQ-VAC-06 | Passed | Confirm deletion and verify the vacancy is absent | The dialog confirmed Delete for the exact test-owned vacancy. It had zero linked candidates. ID `27` returned HTTP 404 and disappeared from the search results. |

The final vacancy-only run passed **12/12** in headed Chrome 158. The [traceability workbook](traceability-matrix.xlsx) records the 12 implementation references and verified statuses. The requirement mappings and prior results were preserved. No Vacancy Management product defect was confirmed. The Electron confirmation issue limits full-suite verification in that browser. [Final vacancy report](../reports/runs/2026-12-09T08-21-57-545Z-7143b854/index.html) · [VAC-06 evidence](../reports/runs/2026-12-09T08-21-57-545Z-7143b854/VAC-06.json) · [VAC-12 evidence](../reports/runs/2026-12-09T08-21-57-545Z-7143b854/VAC-12.json)

The combined regression passed **41/41**. Headed Chrome 158 passed all 16 Candidate and 12 Vacancy tests with the approved local mutation setting. Headless Electron 150 passed all seven baseline and six authentication tests with record changes disabled. The merged Mochawesome report includes each test once. All **14 offline checks** passed, including the original ten recruitment checks and four vacancy checks. [Combined report](../reports/runs/task05-combined-20261209/index.html) · [Candidate and Vacancy report](../reports/runs/2026-12-09T08-24-19-439Z-8463f8f6/index.html) · [Baseline and Authentication report](../reports/runs/2026-12-09T08-19-22-497Z-a017e50c/index.html) · [Offline report](../reports/runs/task05-offline-verified-20261209/index.html)

| Execution | Temporary vacancy IDs created and deleted |
| --- | --- |
| Disposable cleanup proof | 2 |
| Initial vacancy run | 3–9 |
| Electron rerun | 10–16 |
| Dialog diagnostics | 17–20 |
| Final vacancy-only run | 21–27 |
| Candidate and Vacancy regression | 28–34 |

The audit reconciled all 33 temporary vacancy IDs and the six regression candidate IDs `16–21` with verified deletions. The final read-only inventory matched the initial snapshot exactly. It contained job title `1` (QA Task04A Recruitment Specialist), employee `2` (QA Task04A Manager, employee ID `QAT04A01`), active unpublished vacancy `1` (QA Full Vacancy Task04A), and candidate `1` (QA Task04A Known), still linked to that vacancy. No temporary records remained. The regression's VAC-12 deleted vacancy `34` through the UI. [Initial inventory](../reports/runs/2026-12-09T08-08-16-688Z-0f1d13ff/vacancy-inventory.json) · [Final inventory](../reports/runs/2026-12-09T08-28-43-290Z-104ec444/vacancy-inventory.json) · [Cleanup reconciliation](../reports/runs/task05-combined-20261209/cleanup-reconciliation.json) · [Regression deletion evidence](../reports/runs/2026-12-09T08-24-19-439Z-8463f8f6/VAC-12.json)

TestLink returned HTTP 200 before and after verification. The credential audit found no leaks in the 81 scanned report and log files. JavaScript syntax and Git whitespace checks passed. The case table is ready for the user's manual TestLink entry.
