# Final Software Testing and Quality Assurance Report — OrangeHRM Recruitment Module

**Project Repository:** `testing-project` (branch `feature/recruitment-framework`)  
**Application Under Test:** OrangeHRM Starter 5.9.1 (`http://localhost/orangehrm`)  
**Course:** Software Testing and Quality Assurance  
**Report Date:** December 15, 2026  

---

## 1. Introduction

This report consolidates the testing design, implementation, execution, defect analysis, and software quality evaluation conducted on the OrangeHRM Starter 5.9.1 Recruitment module across Tasks 01 through 08. All metrics, defect classifications, and conclusions are grounded exclusively in executed Cypress and Mocha runs, Excel test specifications, TestLink XML exports, audit logs, and read-only database inventories present in the repository. The 18-section layout used here is this report's organizational choice to present all project artifacts systematically rather than a structure prescribed by an official assignment brief in the repository.

## 2. Project Background

OrangeHRM Starter 5.9.1 is an open-source Human Resource Management web application built on PHP, Symfony/REST v2 APIs, and a Vue 3 frontend (`oxd` component library). Because public demonstration instances (`opensource-demo.orangehrmlive.com`) prohibit destructive mutations and concurrent multi-user interference, a dedicated local XAMPP deployment (`http://localhost/orangehrm`, isolated local MariaDB database) was provisioned for controlled, repeatable automated testing alongside a local TestLink instance (`http://localhost/testlink/login.php`).

**Division of Responsibilities:**
- The student manually installed and configured the local TestLink project, authored/imported the requirement specifications and test cases, and personally entered test execution results into TestLink.
- Automated Cypress suites, Page Object Model abstractions, Excel data adapters, safety/cleanup guards, and Mochawesome reporting were built and executed in this repository against the local OrangeHRM target.

## 3. Objectives

Aligned with [README.md](../README.md), the project pursued the following testing objectives:

1. Apply the Software Testing Life Cycle (STLC) from requirement analysis and test design through regression execution and quality evaluation.
2. Automate end-to-end functional regression testing across Authentication, Candidate Management, Vacancy Management, and Recruitment Workflow using Cypress and the Page Object Model (POM).
3. Implement external Excel-driven test data management with runtime placeholder substitution and strict input-validation coverage.
4. Enforce environment-aware mutation safety guards and deterministic synthetic test-data cleanup.
5. Maintain bidirectional traceability between documented requirements, TestLink exports, Excel test cases, and executable Cypress specs.
6. Produce reproducible execution evidence and academic QA documentation. *(Note: BDD feature files in `features/` and k6 load scripts in `performance/` remain unpopulated scope items outside this functional submission.)*

## 4. Scope

### In Scope (Implemented & Verified)
- **Authentication (`AUTH-01`–`AUTH-06`, 6 cases):** Valid administrator login, invalid username/password rejection, empty-field validation, unauthenticated access redirection (`HTTP 302`), and logout session invalidation.
- **Candidate Management (`CAN-01`–`CAN-16`, 16 cases):** Candidate creation (full and mandatory-only), mandatory/email validation, search/filtering (name autocomplete, vacancy, status, nonexistent query), read-only profile verification, email update and persistence, resume upload (`.pdf`) and download verification, unsupported file rejection (`.svg`), and 30/31-character first-name boundary testing.
- **Vacancy Management (`VAC-01`–`VAC-12`, 12 cases):** Vacancy creation (full and mandatory-only with default switches), mandatory/numeric validation, vacancy search, description edit and persistence, active/inactive status toggling (`Closed` badge), and UI deletion with confirmation modal and dependency safety.
- **Recruitment Workflow (`REC-01`–`REC-06`, 6 cases):** Shortlisting, interview scheduling (title, interviewer autocomplete, dynamic future date, normalized time, notes), candidate rejection, marking interviews passed/failed, persistence verification across reopening/list/history views, and stage transition matrix enforcement (`Application Initiated`, `Shortlisted`, `Interview Scheduled`, `Interview Passed`, `Interview Failed`, and terminal `Rejected`).
- **Supporting Verification:** `7` baseline E2E tests (`excel-reader.cy.js`, `smoke.cy.js`, `local-navigation.cy.js`) and `17` offline Mocha contract/safety checks (`recruitment-offline.cjs`).

### Out of Scope
- Downstream post-interview statuses (`Offer Job`, `Offer Declined`, `Hired`) beyond verifying `Offer Job` button availability after `Interview Passed`.
- Non-administrator role-based access control (e.g., Hiring Manager, ESS accounts).
- Cross-browser verification outside Chromium/Electron on Linux (Firefox/WebKit).
- Behavior-Driven Development (`features/`) and k6 performance/load testing (`performance/`).

## 5. Test Environment and Tools

| Component | Observed Version / Configuration | Role in Project |
|---|---|---|
| **Application** | OrangeHRM Starter 5.9.1 at `http://localhost/orangehrm` | System Under Test (loopback-restricted XAMPP deployment) |
| **Web & Database Server** | XAMPP Apache 2.4.58, PHP 8.0.30, MariaDB 10.4.32 (isolated local DB) | Local hosting and isolated QA database |
| **Test Automation** | Cypress `16.5.0`, Node.js `v24.18.0`, JavaScript (CommonJS/ESM) | E2E browser automation and API verification |
| **Browsers Executed** | Chrome `158` (headless & headed), Electron `150` (headless) | Cross-mode test execution |
| **Data Engine** | `xlsx` (`^0.18.5`), [excelReader.js](../utils/excelReader.js) | External Excel dataset parsing |
| **Reporting** | `cypress-mochawesome-reporter` (`^5.0.0`) | Per-run HTML & JSON execution reports (`reports/runs/`) |
| **Offline Verification** | Mocha (`--experimental-vm-modules`) | Mocked contract, safety, and date/time unit checks |
| **Test Management** | TestLink (`http://localhost/testlink/login.php`) + XML exports | Requirement and test case management (student-managed) |

**Environment & Safety Controls ([cypress.config.js](../cypress.config.js), [environment.js](../utils/environment.js)):**
- `testIsolation: true`, `defaultCommandTimeout: 15000`, `pageLoadTimeout: 120000`, `video: false`.
- `ALLOW_RECORD_CHANGES` defaults to `false` for read-only suites; mutations are strictly blocked on `opensource-demo.orangehrmlive.com` and require `APPROVED_MUTATION_URL === BASE_URL` plus page-origin validation via `cy.requireRecordChanges({ checkPage: true })`.

## 6. Testing Methodology

1. **Requirement-Driven Design:** Documented 20 functional requirements and 40 test cases with 62 detailed steps in [test-cases.xlsx](test-cases.xlsx) and TestLink XML files.
2. **Page Object Model (POM):** Encapsulated UI locators, synchronization waits, and API assertions in five page objects: [LoginPage.js](../cypress/pages/LoginPage.js), [DashboardPage.js](../cypress/pages/DashboardPage.js), [RecruitmentPage.js](../cypress/pages/RecruitmentPage.js), [CandidatePage.js](../cypress/pages/CandidatePage.js), and [VacancyPage.js](../cypress/pages/VacancyPage.js).
3. **Excel-Driven Parameterization:** Separated test inputs and expected outcome contracts into four Excel fixtures (`authentication.xlsx`, `candidates.xlsx`, `vacancies.xlsx`, `recruitment-workflow.xlsx`), resolved safely through an allowlisted placeholder engine ([placeholders.js](../utils/placeholders.js)).
4. **Deterministic Synthetic Data & Cleanup:** Shared persistent prerequisites (`jobTitle: 1`, `employee: 2`, `vacancy: 1`, `candidate: 1`) remain unmodified; per-test temporary records are tagged with 16-hex-character run IDs (`QA<runId>`, `+<runId>@example.com`), tracked by [`TemporaryRecruitmentRecords`](../cypress/support/recruitmentRecords.js#L120-L276), audited to `recruitment-records.jsonl` / `recruitment-deletions.jsonl`, and verified deleted (`HTTP 404`) in `afterEach`.
5. **Condition-Based Synchronization:** Replaced arbitrary `cy.wait()` delays with `cy.intercept()` aliases, spinner-absence assertions, and DOM state checks.

## 7. Requirements Analysis

Twenty functional requirements are tracked in [traceability-matrix.xlsx](traceability-matrix.xlsx) and [traceability-matrix.md](traceability-matrix.md):

| Specification Area | Requirement IDs | Count | Linked Test Cases |
|---|---|---|---|
| Authentication Requirements | `REQ-AUTH-01` – `REQ-AUTH-05` | 5 | `AUTH-01` – `AUTH-06` (6 cases) |
| Candidate Management Requirements | `REQ-CAN-01` – `REQ-CAN-07` | 7 | `CAN-01` – `CAN-16` (16 cases) |
| Vacancy Management Requirements | `REQ-VAC-01` – `REQ-VAC-06` | 6 | `VAC-01` – `VAC-12` (12 cases) |
| Recruitment Workflow Requirements | `REQ-REC-01` – `REQ-REC-02` | 2 | `REC-01` – `REC-06` (6 cases) |
| **Total** | **20 Requirements** | **20** | **40 Functional Cases** |

*(Note: `testlink/requirements/` contains XML requirement specifications for Candidates, Vacancies, and Recruitment Workflow; `REQ-AUTH-01`–`REQ-AUTH-05` are referenced directly in `testlink/test-cases/authentication.xml` and `traceability-matrix.xlsx`.)*

## 8. Test Planning and Test Design

Test design balanced positive functional verification with negative validation, boundary analysis, and transition-rule enforcement:
- **Priority distribution:** `15` High-priority cases (`37.5%`) and `25` Medium-priority cases (`62.5%`).
- **Positive vs. Negative/Guard distribution:** `24` positive functional cases (`60.0%`) and `16` negative, validation, access-control, boundary, or transition-guard cases (`40.0%`), including `CAN-16` (30-char accept / 31-char reject boundary), `CAN-15` (unsupported `.svg` rejection), `VAC-03`–`VAC-06` (zero backend mutations on invalid vacancy submits), and `REC-06` (disallowed transition checks across five status stages).
- **Persistent synthetic prerequisites ([recruitmentData.js](../utils/recruitmentData.js#L10-L17)):** `QA Task04A Recruitment Specialist` (Job Title ID `1`), `QA Task04A Manager` (`QAT04A01`, Employee Number `2`), `QA Full Vacancy Task04A` (Vacancy ID `1`, active, unpublished), and `QA Task04A Known` (Candidate ID `1`, `Application Initiated`).

## 9. Test Implementation and Execution

### Implementation Artifacts
- **Specs:** [authentication.cy.js](../cypress/e2e/authentication.cy.js), [candidates.cy.js](../cypress/e2e/candidates.cy.js), [vacancies.cy.js](../cypress/e2e/vacancies.cy.js), [recruitment-workflow.cy.js](../cypress/e2e/recruitment-workflow.cy.js), [excel-reader.cy.js](../cypress/e2e/excel-reader.cy.js), [smoke.cy.js](../cypress/e2e/smoke.cy.js), [local-navigation.cy.js](../cypress/e2e/local-navigation.cy.js).
- **Data Builders:** [recruitmentData.js](../utils/recruitmentData.js), [vacancyData.js](../utils/vacancyData.js), [recruitmentWorkflowData.js](../utils/recruitmentWorkflowData.js) (dynamic future `YYYY-MM-DD` interview dates via `dateOffsetDays` and `hh:mm AM/PM` to `HH:mm` conversion).
- **Setup & Verification Specs:** [recruitment-preflight.cy.js](../cypress/setup/recruitment-preflight.cy.js), [recruitment-seed.cy.js](../cypress/setup/recruitment-seed.cy.js), [candidate-safety.cy.js](../cypress/setup/candidate-safety.cy.js), [vacancy-safety.cy.js](../cypress/setup/vacancy-safety.cy.js), and [recruitment-offline.cjs](../cypress/setup/recruitment-offline.cjs).

### Execution Progression
- **Task 04A/04B (Dec 8–9, 2026):** Provisioned local instance and prerequisites; automated and passed `AUTH-01`–`AUTH-06` (`6/6`), baseline (`7/7`), and `CAN-01`–`CAN-16` (`16/16`).
- **Task 05 (Dec 9, 2026):** Automated and passed `VAC-01`–`VAC-12` (`12/12` in headed Chrome; combined `41/41` across baseline, auth, candidates, vacancies; `14/14` offline checks).
- **Task 06 (Dec 15, 2026):** Implemented and passed `REC-01`–`REC-06` (`6/6` focused in Electron 150; `34/34` mutation regression in headed Chrome; `13/13` read-only regression in Electron 150; `17/17` offline checks).
- **Task 07 (Dec 15, 2026):** Conducted full regression verification. After diagnosing `VAC-12` failing intermittently under X11-throttled headed Chrome (`6e2dc37a`, `ce15ef39`), verified `vacancies.cy.js` (`12/12`) and the full 34-case functional suite (`34/34`) in headless Chrome 158 (`92e27f59`) alongside the read-only Electron 150 suite (`13/13`, `dce15b9b`) and post-run read-only inventories (`1f3902f1`, `f70cff81`).

## 10. TestLink Management

TestLink (`http://localhost/testlink/login.php`) served as the formal test management repository for requirements and manual test execution tracking, kept distinct from Cypress automated execution:
- **Student-Owned Manual Execution (40/40 Passed):** The student manually created and configured the TestLink project, imported/organized the requirement specifications and 40 test cases, and personally executed and recorded all 40 test cases in TestLink with **40/40 Passed**.
- **Repository Artifacts vs. Execution Proof:** XML files preserved under [documentation/testlink/](testlink/) are requirement and test-case definition exports (their `<summary>` fields retain initial `"Status: not executed."` template text) and do **not** serve as proof of the manual TestLink execution results. Manual entry tables for TestLink synchronization are recorded in [test-summary-report.md](test-summary-report.md).
- **Evidence Boundary:** No TestLink execution screenshot or TestLink HTML/XML execution export is currently stored in this repository; optional manual screenshot attachment slots are documented in [evidence-index.md](evidence-index.md).

## 11. Test Results and Metrics

To prevent conflating disparate verification layers, automated Cypress functional E2E cases, manual TestLink execution, baseline environment checks, offline unit checks, and requirement mappings are reported separately below using verified Task 07 reports (`dce15b9b`, `92e27f59`, `6e2dc37a`, `1f3902f1`, `f70cff81`).

### 11.1 Automated Cypress Functional Execution (40 Planned Cases)

| Module | Case IDs | Planned | Executed | Passed (Final Verified) | Failed | Skipped | Pass Rate (Final Verified) | Browser & Mode |
|---|---|---:|---:|---:|---:|---:|---:|---|
| Authentication | `AUTH-01`–`06` | 6 | 6 | 6 | 0 | 0 | 100.0% | Electron 150 (headless) |
| Candidate Management | `CAN-01`–`16` | 16 | 16 | 16 | 0 | 0 | 100.0% | Chrome 158 (headless) |
| Vacancy Management | `VAC-01`–`12` | 12 | 12 | 12 | 0 | 0 | 100.0% | Chrome 158 (headless) |
| Recruitment Workflow | `REC-01`–`06` | 6 | 6 | 6 | 0 | 0 | 100.0% | Chrome 158 (headless) |
| **Total Automated Functional** | **`40` unique IDs** | **40** | **40** | **40** | **0** | **0** | **100.0%** | **Verified Dec 15, 2026** |

*(Note: In the initial Task 07 headed Chrome run `6e2dc37a`, `33/34` functional mutation cases passed and `1` (`VAC-12`) timed out on the confirmation overlay visibility check—with possible X11 display/transition throttling as a contributing factor—yielding `39/40 = 97.5%` before headless Chrome verification achieved `40/40 = 100.0%`.)*

### 11.2 Manual TestLink, Baseline, Offline, and Safety Verification (Separate from Automated Functional Total)

| Verification Layer | Executed | Passed | Failed | Pending / Skipped | Pass Rate | Evidence |
|---|---:|---:|---:|---:|---:|---|
| Manual TestLink Execution (`AUTH`, `CAN`, `VAC`, `REC`) | 40 | 40 | 0 | 0 | 100.0% | Personally executed and recorded in TestLink by the student (repo XML exports are definitions only) |
| Baseline E2E (`excel-reader` 3, `smoke` 1, `local-navigation` 3) | 7 | 7 | 0 | 0 | 100.0% | [dce15b9b](../reports/runs/2026-12-15T12-03-01-237Z-dce15b9b/index.html) |
| **Combined Automated Cypress E2E (40 Functional + 7 Baseline)** | **47** | **47** | **0** | **0** | **100.0%** | `dce15b9b` + `92e27f59` |
| Offline Contract & Safety Checks (`recruitment-offline.cjs`) | 17 | 17 | 0 | 0 | 100.0% | CLI Mocha execution |
| Read-Only Inventory Safety (`candidate-safety` + `vacancy-safety`) | 2 | 2 | 0 | 2 intentionally skipped because `ALLOW_RECORD_CHANGES=false` | 100.0% | [1f3902f1](../reports/runs/2026-12-15T12-37-48-011Z-1f3902f1/candidate-inventory.json), [f70cff81](../reports/runs/2026-12-15T12-38-27-658Z-f70cff81/vacancy-inventory.json) |

### 11.3 Requirement Mapping, Cleanup, and Security Metrics

- **Documented Requirement Mapping:** **20 / 20 (100.0%)** documented requirements in [traceability-matrix.xlsx](traceability-matrix.xlsx) are mapped to test cases. This indicates complete mapping of the 20 documented project requirements, not proof of complete system requirement coverage of OrangeHRM Starter 5.9.1.
- **Temporary Data Cleanup (Task 07):** **52 / 52 (100.0%)** created temporary candidates and vacancies reconciled with verified `HTTP 404` deletions across all four Task 07 mutation runs (`0` unreconciled records).
- **Credential Safety Audit (Task 07):** **0** credential exposures across **54** scanned report, JSON, evidence, and audit files.

## 12. Defect Analysis

Detailed evidence and classification are documented in [defect-analysis.md](defect-analysis.md). Across Tasks 04–07, **9** issues were cataloged: **two low-severity application issues were identified** (`DEF-02` and `DEF-03`), and **no confirmed blocking application defects were identified within the tested scope**.

- **Low-Severity Application Issues Identified (2):**
  - `DEF-02`: Interview scheduling API route typo (`POST .../shedule-interview`) in OrangeHRM 5.9.1.
  - `DEF-03`: Unhandled client promise rejection when concurrent dashboard `401` responses race early logout (`AUTH-06`), mitigated via dashboard loader completion waits in [`DashboardPage.verifyDashboard`](../cypress/pages/DashboardPage.js#L11-L17).
- **Browser / Environment Limitations (2):**
  - `DEF-01` (`VAC-12` overlay issue): In Electron 150 (`c675add3`) and X11-throttled headed Chrome (`6e2dc37a`, `ce15ef39`), `VAC-12` timed out on `Yes, Delete` failing `Element.checkVisibility()` while `.oxd-overlay` retained `fade-enter-from` at opacity `0` (observed symptom), with paused `requestAnimationFrame` painting preventing Vue `<Transition>` completion identified as a possible contributing factor rather than a conclusively proven root cause. Headless Chrome 158 (`25b36d3b`, `92e27f59`) passed `VAC-12` cleanly.
  - `DEF-06`: Headless Electron 150 `cy.screenshot()` `30000ms` timeout on failure, mitigated with `screenshotOnRunFailure: false` and structured JSON evidence.
- **Automation / Test-Script Defects (3, all resolved):** `DEF-04` (empty `middleName` double-space normalization), `DEF-05` (datepicker overlap and `requireRunId` import in Task 06), and `DEF-08` (Task 04B/05 assertion and ID-type fixes).
- **Unresolved Issue (1):** `DEF-07` (Dec 9 headless Chrome 75s stall on `local-navigation.cy.js`; `local-navigation.cy.js` passes reliably in Electron 150).
- **Documentation Gap (1):** `DEF-09` (five pre-existing `0`-byte markdown templates left untouched per project confirmation, and missing `testlink/requirements/authentication.xml`).

## 13. Software Quality Evaluation

As evaluated in [quality-evaluation.md](quality-evaluation.md):
- **Functional Quality:** OrangeHRM Starter 5.9.1 demonstrated high stability across all 40 tested cases, enforcing mandatory/format/length validations, preventing unauthorized access, persisting candidate/vacancy updates and resume attachments, and enforcing recruitment workflow state transitions cleanly.
- **Framework Quality:** The Cypress + POM + Excel architecture achieves full test isolation, zero arbitrary `cy.wait()` calls, deterministic run-scoped synthetic data, strict mutation-target safeguards (`localhost` only, demo host blocked), zero credential leaks, and 100% temporary record cleanup.

## 14. Limitations

1. Browser verification is limited to Chrome 158 and Electron 150 on Linux; Firefox and WebKit were not tested.
2. All automated runs authenticate as a single Administrator role; Hiring Manager and ESS permissions are untested.
3. Post-interview states (`Offer Job`, `Offer Declined`, `Hired`) were not automated beyond confirming `Offer Job` availability after `Interview Passed`.
4. BDD (`features/`) and k6 performance testing (`performance/`) remain unimplemented.
5. No PNG UI screenshots or TestLink execution exports reside inside the repository (`screenshotOnRunFailure: false`).

## 15. Recommendations

1. Run functional regression suites (`candidates.cy.js`, `vacancies.cy.js`, `recruitment-workflow.cy.js`) in **headless Chrome 158 (`--browser chrome`)** to avoid the modal overlay visibility timeout observed under Electron 150 and headed Chrome (`DEF-01`).
2. Keep `ALLOW_RECORD_CHANGES=false` as the default safety configuration in `cypress.env.json` outside authorized local mutation runs.
3. Retain [evidence-index.md](evidence-index.md) and attach manual TestLink execution screenshots in a dedicated non-code folder if required by course submission guidelines.
4. Implement BDD feature coverage (`features/`) and k6 load tests (`performance/`) if required as a separate subsequent milestone.

## 16. Conclusion

The OrangeHRM Recruitment QA project achieved **40/40 (100.0%)** passing automated Cypress functional cases, **7/7 (100.0%)** passing baseline E2E tests (**47/47** combined automated Cypress E2E), **17/17 (100.0%)** passing offline verification checks, and **40/40 Passed** on the 40 cases personally executed and recorded by the student in TestLink (distinct from the repository XML definition exports). All **20/20** documented requirements in the traceability matrix are mapped to test cases, without claiming complete system requirement coverage of OrangeHRM Starter 5.9.1. With **two low-severity application issues** identified, **no confirmed blocking application defects** within the tested scope, **100.0%** temporary test-data cleanup (`52/52` reconciled in Task 07), and **zero** exposed credentials across all audited artifacts, the test suite and documentation form a complete, reproducible, and submission-ready functional QA package.

## 17. References

- [README.md](../README.md) — Project overview and objectives
- [local-environment-setup.md](local-environment-setup.md) — XAMPP OrangeHRM 5.9.1 deployment and configuration guide
- [test-data-management.md](test-data-management.md) — Prerequisites, synthetic data generation, and cleanup procedures
- [test-summary-report.md](test-summary-report.md) — Chronological Task 04–07 execution logs and TestLink entry tables
- [traceability-matrix.md](traceability-matrix.md) & [traceability-matrix.xlsx](traceability-matrix.xlsx) — Requirement-to-test traceability
- [test-cases.xlsx](test-cases.xlsx) — Formal 40-case design specifications and 62 detailed steps
- [defect-analysis.md](defect-analysis.md) — Detailed defect classification and `VAC-12` diagnostic analysis
- [quality-evaluation.md](quality-evaluation.md) — Comprehensive quality metrics and residual risk evaluation
- [evidence-index.md](evidence-index.md) — Organized index of reports, JSON evidence, audit logs, and TestLink exports

## 18. Appendices and Evidence

- **Appendix A — Case-Level Traceability:** Full 40-case table in [traceability-matrix.md](traceability-matrix.md).
- **Appendix B — Organized Evidence Index:** Complete mapping of Mochawesome HTML/JSON reports, per-case JSON evidence (`VAC-03`–`06`, `VAC-12`, `REC-01`–`06`), cleanup reconciliation logs, and TestLink XML files in [evidence-index.md](evidence-index.md).
- **Appendix C — Presentation Materials:** Slide outline in [presentation-outline.md](presentation-outline.md) and interactive HTML slide deck in [presentation.html](presentation.html).
