# Authentication functional test results

**Execution date** December 8, 2026

**Environment** OrangeHRM Starter 5.9.1 at `http://localhost/orangehrm`, Cypress 16.5.0, headless Chrome 158.

## Implementation and data

The six independently reported tests are in [authentication.cy.js](../cypress/e2e/authentication.cy.js). The suite requires a local target with record changes disabled. A `before()` hook loads the [authentication workbook](../cypress/fixtures/authentication.xlsx) through the existing Node-side `readExcel` task and checks case IDs, duplicates, required fields, and expected outcome codes against the TestLink case contract. Cypress retrieves the configured credentials through `cy.env()`, and the existing placeholder resolver substitutes them while preserving blank cells and intentionally invalid values.

The form tests use `beforeEach()` to visit and verify the login screen. Cypress test isolation starts each test with independent browser state. The suite uses `LoginPage` for entering credentials and checking validation, and `DashboardPage` for dashboard verification and logout. Both credential entry and retrieval suppress command logging. Failure screenshots were disabled for these runs.

The TestLink export and test-case workbook specify a protected Recruitment page for AUTH-05 and AUTH-06 without naming a route. Both cases use the existing Candidates route, `/orangehrm/web/index.php/recruitment/viewCandidates`. AUTH-05 checks the server redirect and the resulting login page. AUTH-06 verifies that revisiting that route after logout requires authentication.

## Results for recording in TestLink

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

## Intermittent logout failure

The [initial combined regression](../reports/runs/2026-12-08T10-57-04-940Z-9199b26d/index.html) recorded **12 passed, 1 failed**. In AUTH-06, Apache logged the logout response and six dashboard API requests returning HTTP 401 in the same second. In the installed OrangeHRM client, the 401 handler rejects without an error object, and the cache interceptor then attempts to read its `response` property. Cypress reported the resulting unhandled rejection.

`DashboardPage.verifyDashboard()` now checks that a widget body is present and retries until the dashboard loaders disappear. This lets the dashboard finish rendering before logout or navigation. The existing authentication assertions and application exception handling still apply.
