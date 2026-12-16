# Defect Analysis Report — OrangeHRM Recruitment QA Project

## 1. Introduction

This report presents an evidence-based defect analysis of the OrangeHRM Starter 5.9.1 Recruitment QA Automation Project across Tasks 01–07. Every observed anomaly, intermittent failure, and specification or tooling gap recorded during test development, focused execution, and full regression verification is classified strictly by root cause using verifiable Mochawesome reports, JSON failure artifacts, audit logs, and source files.

## 2. Scope

The analysis covers all artifacts and execution evidence generated between December 8 and December 15, 2026 under `http://localhost/orangehrm`:

- **Modules evaluated:** Authentication (`AUTH-01`–`AUTH-06`), Candidate Management (`CAN-01`–`CAN-16`), Vacancy Management (`VAC-01`–`VAC-12`), Recruitment Workflow (`REC-01`–`REC-06`), baseline environment/Excel verification (`7` tests), and offline unit/contract checks (`17` checks).
- **Evidence reviewed:** [test-summary-report.md](test-summary-report.md), [traceability-matrix.md](traceability-matrix.md), [traceability-matrix.xlsx](traceability-matrix.xlsx), [test-cases.xlsx](test-cases.xlsx), [test-data-management.md](test-data-management.md), all Cypress specs in `cypress/e2e/` and `cypress/setup/`, all Excel fixtures in `cypress/fixtures/`, and Mochawesome reports/evidence in `reports/runs/`.

## 3. Methodology

1. **Artifact inspection:** Checked file completeness across `documentation/`, reconciled all 40 case definitions against Excel fixtures and TestLink XML exports, and inspected all historical and Task 07 `index.json` reports.
2. **Failure reproduction and isolation:** Separated failures observed in initial test development (and subsequently fixed) from environment-dependent failures observed during Task 05 and Task 07 regression runs.
3. **Strict taxonomy classification:** Every issue is assigned one of five categories:
   - **Confirmed application defect** (verified fault or race condition in OrangeHRM Starter 5.9.1)
   - **Automation / test-script defect** (selector, synchronization, assertion, or helper bug in test code)
   - **Browser or environment limitation** (browser rendering, X11 display throttling, or screenshot capture constraint)
   - **Test data or configuration issue** (documentation/fixture/config gap)
   - **Unresolved issue requiring further investigation** (historical failure whose root cause was not definitively isolated)
4. **Observation vs. inference separation:** Observed DOM/HTTP/Mochawesome symptoms are explicitly distinguished from analytical explanations of underlying causes.

## 4. Evidence

| Issue ID | Observed Run / Artifact | Observed Symptom |
|---|---|---|
| `DEF-01` | [2026-12-09T08-19-13-671Z-c675add3](../reports/runs/2026-12-09T08-19-13-671Z-c675add3/index.json), [2026-12-15T12-05-10-973Z-6e2dc37a](../reports/runs/2026-12-15T12-05-10-973Z-6e2dc37a/index.json), [2026-12-15T12-18-44-160Z-ce15ef39](../reports/runs/2026-12-15T12-18-44-160Z-ce15ef39/index.json) vs. [2026-12-15T12-27-03-667Z-92e27f59](../reports/runs/2026-12-15T12-27-03-667Z-92e27f59/index.json) | `VAC-12` failed at [`VacancyPage.remove`](../cypress/pages/VacancyPage.js#L176) waiting 15s for `Yes, Delete` visibility; Electron diagnostic recorded `.oxd-overlay ... fade-enter-from fade-enter-active` at opacity `0`. Headed Chrome failed twice on `12-15` (`12:05Z`, `12:18Z`) after passing earlier at `11:26Z`. Headless Chrome passed `12/12` and `34/34`. |
| `DEF-02` | [workflow-probe.json](../reports/runs/2026-12-15T11-11-43-775Z-7f8bb032/workflow-probe.json), [CandidatePage.js](../cypress/pages/CandidatePage.js#L273) | OrangeHRM 5.9.1 serves interview scheduling at `POST /web/index.php/api/v2/recruitment/candidates/{id}/shedule-interview`. |
| `DEF-03` | [2026-12-08T10-57-04-940Z-9199b26d](../reports/runs/2026-12-08T10-57-04-940Z-9199b26d/index.html), [DashboardPage.js](../cypress/pages/DashboardPage.js#L11-L17) | In `AUTH-06`, logout triggered while 6 dashboard API requests returned `HTTP 401`; OrangeHRM's client 401 handler rejected without an error object, causing the cache interceptor to read `.response` on `undefined`. |
| `DEF-04` | [2026-12-09T08-09-52-544Z-ec0c5954](../reports/runs/2026-12-09T08-09-52-544Z-ec0c5954/index.json), [2026-12-09T07-20-28-550Z-0c13b10f](../reports/runs/2026-12-09T07-20-28-550Z-0c13b10f/index.html) | OrangeHRM renders employee full names with empty `middleName` as `"QA  Task04A Manager"` (double space). Six initial `VAC-*` checks and initial `CAN-*` whitespace checks failed until normalized. |
| `DEF-05` | [2026-12-15T11-08-23-388Z-07e32519](../reports/runs/2026-12-15T11-08-23-388Z-07e32519/index.json), [2026-12-15T11-21-26-599Z-5c782907](../reports/runs/2026-12-15T11-21-26-599Z-5c782907/index.json) | Temporary workflow probe failed on `.oxd-calendar-date` overlapping `Notes`; initial `recruitment-workflow.cy.js` failed `6/6` on `TypeError: requireRunId is not a function`. |
| `DEF-06` | [2026-12-15T11-04-48-459Z-1dfdf14e](../reports/runs/2026-12-15T11-04-48-459Z-1dfdf14e/index.json) | `cy.screenshot()` timed out after `30000ms` on failure in headless Electron 150 when `screenshotOnRunFailure` was enabled. |
| `DEF-07` | [chrome-navigation.log](../reports/runs/task04b-combined-20261209/chrome-navigation.log) | On December 9, `local-navigation.cy.js` in headless Chrome 158 did not complete within 75s (`SIGTERM`). |
| `DEF-08` | [documentation/](../documentation/) directory listing, [testlink/requirements/](../documentation/testlink/requirements/) | `test-plan.md`, `test-scenarios.md`, `requirement-analysis.md`, `test-cases.md`, and `defect-report.md` are `0` bytes; `testlink/requirements/` has no `authentication.xml`. |

## 5. Findings

### 5.1 Detailed Analysis of `VAC-12` Confirmation Dialog Overlay Failure (`DEF-01`)

- **Observed failure:** In Task 05 (Electron 150) and Task 07 (`12:05Z` and `12:18Z` in headed Chrome 158), `VAC-12 - Delete Test-Owned Vacancy` timed out waiting `15000ms` at [`VacancyPage.remove`](../cypress/pages/VacancyPage.js#L176) on `confirmationButton().should("be.visible")`. In Task 07's headed Chrome failure, Cypress reported that `Element.checkVisibility()` returned `false` even though the `Yes, Delete` button itself computed `display: block`, `visibility: visible`, `opacity: 1`, and `content-visibility: visible`. In Task 05's Electron diagnostic (`c675add3`), the ancestor `.oxd-overlay` retained classes `fade-enter-from fade-enter-active` with computed opacity `0`. Meanwhile, `VAC-12` passed in headed Chrome earlier on December 9 (`7143b854`, `8463f8f6`) and December 15 (`9b62804c`), and passed consistently in headless Chrome 158 (`25b36d3b` in `8.2s`, `92e27f59`).
- **Analytical explanation (distinct from observation):** Cypress's `be.visible` assertion uses `Element.checkVisibility()`, which evaluates ancestor opacity. Vue 3 `<Transition name="fade">` applies `fade-enter-from` (`opacity: 0`) on frame 0 and schedules removal on the next `requestAnimationFrame`. When headless Electron or an idle/occluded X11 window in headed Chrome throttles or pauses `requestAnimationFrame` painting, `.oxd-overlay` remains stuck at `opacity: 0` while the underlying DOM dialog is mounted. Headless Chrome's shell ticks animation frames without X11 display-compositor throttling, allowing the transition to complete normally.
- **Classification:** **Browser or environment limitation** (not an OrangeHRM application defect).

### 5.2 Consolidated Classification of All Observed Issues

| ID | Issue Summary | Classification | Status | Impact |
|---|---|---|---|---|
| `DEF-01` | `VAC-12` `.oxd-overlay` `fade-enter-from` visibility timeout in Electron 150 / throttled headed Chrome | Browser or environment limitation | Active under Electron / throttled X11; passes in headless Chrome 158 | High for Electron/throttled X11 (`VAC-12`); mitigated by headless Chrome execution |
| `DEF-02` | Interview scheduling REST route typo (`.../shedule-interview`) | Confirmed application defect (API typo) | Present in OrangeHRM 5.9.1; accommodated in test helpers | Low — UI workflow succeeds (`HTTP 200`), affects direct API consumers |
| `DEF-03` | Client unhandled rejection on concurrent dashboard `401` responses during early logout (`AUTH-06`) | Confirmed application defect (client race) | Mitigated in [`DashboardPage.verifyDashboard`](../cypress/pages/DashboardPage.js#L11-L17) | Low — resolved in automation by awaiting widget loader completion |
| `DEF-04` | Double space in UI full-name rendering when employee `middleName` is empty + initial strict whitespace test assertions | Automation/test-script defect (plus minor UI formatting quirk) | Fixed in `VacancyPage.js` and `CandidatePage.js` | None remaining after whitespace normalization |
| `DEF-05` | Task 06 datepicker overlap on `Notes` in temporary probe and unexported `requireRunId` import in initial workflow spec | Automation/test-script defect | Fixed before final Task 06/07 runs (`d906feb6`, `92e27f59`) | None remaining |
| `DEF-06` | `cy.screenshot()` `30000ms` timeout on failure in headless Electron 150 | Browser or environment limitation | Mitigated via `screenshotOnRunFailure: false` + JSON failure evidence | Loss of automatic PNG failure screenshots in Electron runs |
| `DEF-07` | Task 04B headless Chrome stall on `local-navigation.cy.js` (`chrome-navigation.log`) | Unresolved issue requiring further investigation | Historical (`2026-12-09`); `local-navigation.cy.js` passes in Electron 150 | Medium diagnostic gap for `local-navigation.cy.js` in headless Chrome |
| `DEF-08` | Historical Task 04B/05 test defects (deletion ID string-vs-number check, `CAN-16` call count, `VAC-12` footer selector & post-delete row lookup) | Automation/test-script defect | Fixed in Task 04B/05; verified passing in Task 07 | None remaining |
| `DEF-09` | Pre-existing 0-byte markdown placeholders (`test-plan.md`, `test-scenarios.md`, `requirement-analysis.md`, `test-cases.md`, `defect-report.md`) and missing `testlink/requirements/authentication.xml` | Test data or configuration / documentation gap | Identified; specs exist in `test-cases.xlsx`, `traceability-matrix.xlsx`, and TestLink XML | Low — traceability and reporting are complete in active documents |

## 6. Metrics

| Category | Count | Share of 9 Identified Issues |
|---|---|---|
| Confirmed application defects | 2 (`DEF-02`, `DEF-03`) | 22.2% |
| Automation / test-script defects (resolved) | 3 (`DEF-04`, `DEF-05`, `DEF-08`) | 33.3% |
| Browser or environment limitations | 2 (`DEF-01`, `DEF-06`) | 22.2% |
| Test data / configuration / documentation gaps | 1 (`DEF-09`) | 11.1% |
| Unresolved issues requiring further investigation | 1 (`DEF-07`) | 11.1% |
| **Total issues cataloged** | **9** | **100.0%** |

- **Confirmed blocking application defects in functional scope:** **0** (`AUTH-01`–`AUTH-06`, `CAN-01`–`CAN-16`, `VAC-01`–`VAC-12`, and `REC-01`–`REC-06` all pass against OrangeHRM Starter 5.9.1).

## 7. Limitations

- Analysis is bounded to OrangeHRM Starter 5.9.1 running locally on XAMPP (`http://localhost/orangehrm`) with administrator privileges.
- Headless Chrome 158 was not re-tested on `local-navigation.cy.js` in Task 07 (because the established Task 05–07 read-only command executes baseline + authentication in Electron 150), so `DEF-07` remains unresolved for `local-navigation.cy.js`.
- Downstream post-interview workflow states (`Offer Job`, `Offer Declined`, `Hired`) and non-admin user roles were outside the 40 documented functional cases and remain unverified.

## 8. Recommendations

1. **Standardize functional regression on headless Chrome 158 (`--browser chrome`)** for `candidates.cy.js`, `vacancies.cy.js`, and `recruitment-workflow.cy.js` to avoid X11 compositor throttling (`DEF-01`) and Electron screenshot timeouts (`DEF-06`).
2. **Investigate `local-navigation.cy.js` in headless Chrome 158** in a dedicated diagnostic run to close `DEF-07` cleanly.
3. **Log upstream awareness** for `DEF-02` (`shedule-interview` typo) and `DEF-03` (dashboard `401` interceptor race) if API integrations or custom frontend builds are introduced.
4. **Consolidate or retire empty documentation placeholders** (`DEF-09`) and add `testlink/requirements/authentication.xml` if full TestLink requirement-spec XML parity is desired.

## 9. Conclusion

Across Tasks 04–07, **zero confirmed blocking product defects** were found in OrangeHRM Starter 5.9.1's Recruitment module. All three automation defects discovered during incremental development (`DEF-04`, `DEF-05`, `DEF-08`) were resolved and verified in Task 07 (`47/47` E2E tests passing). The two confirmed application issues (`DEF-02` API route typo and `DEF-03` early-logout `401` client race) are low severity and cleanly accommodated. The primary operational constraint (`DEF-01`) is a browser/compositor transition-painting limitation in Electron 150 and throttled X11 headed Chrome, which does not occur in headless Chrome 158.
