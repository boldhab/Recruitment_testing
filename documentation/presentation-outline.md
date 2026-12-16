---
marp: true
theme: default
paginate: true
title: OrangeHRM Recruitment QA Automation Project
---

# OrangeHRM Recruitment QA Automation Project

**Software Testing & Quality Assurance**  
Application: OrangeHRM Starter 5.9.1 (`http://localhost/orangehrm`)  
Framework: Cypress 16.5 · JavaScript · Excel-Driven · POM · TestLink · Mochawesome  
Date: December 15, 2026

---

## 1. Project Introduction

- **Course Context:** University Software Testing and Quality Assurance project applying STLC practices to an enterprise HR system.
- **Target Module:** OrangeHRM Recruitment (`Authentication`, `Candidates`, `Vacancies`, `Workflow`).
- **Core Goal:** Build a maintainable, data-driven, and reproducible automated QA suite backed by formal requirement traceability and execution evidence.
- **Repository:** `testing-project` (branch `feature/recruitment-framework`).

---

## 2. Objectives and Scope

- **Objectives:**
  - Apply STLC from requirements analysis through regression and quality evaluation.
  - Automate functional testing with Cypress + Page Object Model (POM).
  - Separate test data into external Excel workbooks with runtime placeholders.
  - Enforce mutation safeguards and deterministic test-data cleanup.
- **In Scope:** `40` functional test cases across 4 modules (`20` requirements) + `7` baseline checks + `17` offline checks.
- **Out of Scope:** Downstream `Offer Job` / `Hire` execution, non-admin RBAC roles, BDD (`features/`), and k6 load testing (`performance/`).

---

## 3. OrangeHRM Starter 5.9.1 Application

- **Architecture:** PHP + Symfony REST v2 API (`/web/index.php/api/v2/...`) + Vue 3 frontend (`oxd` UI components).
- **Local Deployment:** Isolated XAMPP stack (Apache 2.4.58, PHP 8.0.30, MariaDB 10.4.32, isolated local database) restricted to loopback (`127.0.0.0/8`, `::1`).
- **Why Local Instance:** Public demo prohibits destructive mutations and suffers from shared-state interference.
- **Persistent QA Prerequisites:**
  - Job Title ID `1`: `QA Task04A Recruitment Specialist`
  - Employee `#2`: `QA Task04A Manager` (`QAT04A01`)
  - Vacancy ID `1`: `QA Full Vacancy Task04A` (active, unpublished)
  - Candidate ID `1`: `QA Task04A Known` (`Application Initiated`, untouched)

---

## 4. Testing Methodology

- **Design Techniques:** Equivalence partitioning, negative input validation, boundary value analysis (`CAN-16`: 30 vs 31 chars), and state-transition testing (`REC-06`).
- **Data-Driven Testing:** Four Excel fixtures (`authentication.xlsx`, `candidates.xlsx`, `vacancies.xlsx`, `recruitment-workflow.xlsx`) with allowlisted placeholders (`placeholders.js`).
- **Synchronization Strategy:** Zero arbitrary `cy.wait()` calls; uses `cy.intercept()` aliases, spinner-absence assertions, and DOM readiness checks.
- **Safety & Cleanup:**
  - `ALLOW_RECORD_CHANGES=false` default; public demo mutations hard-blocked (`environment.js`).
  - Run-scoped synthetic records (`QA<16-hex-runId>`) tracked by `TemporaryRecruitmentRecords`, audited to `.jsonl`, and verified `HTTP 404` on cleanup.

---

## 5. Cypress Automation Architecture

- **Test Isolation:** `testIsolation: true`, cached session login (`cy.loginAsAdmin()`), credential logging suppressed (`{ log: false }`).
- **Page Object Model (`cypress/pages/`):**
  - `LoginPage` · `DashboardPage` · `RecruitmentPage` · `CandidatePage` · `VacancyPage`
- **Support & Utilities (`cypress/support/`, `utils/`):**
  - `excelReader.js` · `environment.js` · `placeholders.js`
  - `recruitmentData.js` · `vacancyData.js` · `recruitmentWorkflowData.js`
  - `recruitmentRecords.js` · `candidatePrerequisites.js`
- **Reporting:** `cypress-mochawesome-reporter` per-run HTML/JSON reports + per-case JSON evidence + read-only inventory specs.

---

## 6. TestLink Test Management

- **Student-Owned Setup & Execution Tracking:**
  - The student manually installed and configured the local TestLink instance (`http://localhost/testlink/login.php`).
  - The student created the project hierarchy and personally recorded test execution results in TestLink.
- **Repository Synchronization:**
  - Requirement specs exported under `documentation/testlink/requirements/` (`candidates.xml`, `vacancies.xml`, `recruitment-workflow.xml`).
  - Test case definitions exported under `documentation/testlink/test-cases/` (`40` cases across 4 XML files).
  - Manual TestLink entry tables documented in `documentation/test-summary-report.md`.

---

## 7. Functional Test Coverage

| Module | Req IDs | Cases | High / Med | Positive / Negative-Guard | Key Verifications |
|---|---|---:|---:|---:|---|
| **Authentication** | `REQ-AUTH-01`–`05` | 6 | 4 / 2 | 2 / 4 | Login, invalid user/pass, required fields, `HTTP 302` redirect, logout |
| **Candidate Mgmt** | `REQ-CAN-01`–`07` | 16 | 4 / 12 | 9 / 7 | Create, validation, search/filter, edit/persist, `.pdf`/`.svg`, 30/31 boundary |
| **Vacancy Mgmt** | `REQ-VAC-01`–`06` | 12 | 4 / 8 | 8 / 4 | Create/defaults, validation, search, edit/persist, active toggle, UI delete |
| **Workflow** | `REQ-REC-01`–`02` | 6 | 3 / 3 | 5 / 1 | Shortlist, schedule interview, reject, pass, fail, transition matrix |
| **Total** | **20 Requirements** | **40** | **15 / 25** | **24 / 16** | **100% Excel + TestLink + Traceability reconciled** |

---

## 8. Execution Results (Task 07 Verified — Dec 15, 2026)

- **Functional Cases:** **40 / 40 Passed (100.0%)** — `0` failed, `0` skipped
  - Authentication (`AUTH-01`–`06`): **6 / 6** (Electron 150 headless, `ALLOW_RECORD_CHANGES=false`)
  - Candidate Management (`CAN-01`–`16`): **16 / 16** (Chrome 158 headless, `ALLOW_RECORD_CHANGES=true`)
  - Vacancy Management (`VAC-01`–`12`): **12 / 12** (Chrome 158 headless, `ALLOW_RECORD_CHANGES=true`)
  - Recruitment Workflow (`REC-01`–`06`): **6 / 6** (Chrome 158 headless, `ALLOW_RECORD_CHANGES=true`)
- **Baseline E2E Suite:** **7 / 7 Passed (100.0%)** (`excel-reader`: 3, `smoke`: 1, `local-navigation`: 3)
- **Combined E2E Total:** **47 / 47 Passed (100.0%)** across verified runs (`dce15b9b` + `92e27f59`)
- **Offline Contract & Safety Checks:** **17 / 17 Passed (100.0%)** (`recruitment-offline.cjs`)
- **Cleanup & Security:** **52 / 52** temporary records deleted (`0` unreconciled); **0** credentials exposed across **54** scanned artifacts.

---

## 9. Defects and Limitations

- **Zero Confirmed Blocking Product Defects** in OrangeHRM Starter 5.9.1.
- **Confirmed Minor Application Issues (2):**
  - `DEF-02`: Interview scheduling API path typo (`POST .../shedule-interview`).
  - `DEF-03`: Client unhandled rejection on concurrent dashboard `401`s during early logout (mitigated in `DashboardPage`).
- **Browser / Environment Limitations (2):**
  - `DEF-01` (`VAC-12` overlay): `.oxd-overlay` (`fade-enter-from`) stays at opacity `0` in Electron 150 and X11-throttled headed Chrome (`33/34` in initial Task 07 headed run), blocking `Element.checkVisibility()`. Passes reliably in headless Chrome 158 (`34/34`).
  - `DEF-06`: Headless Electron `cy.screenshot()` timeout (`screenshotOnRunFailure: false` + JSON evidence).
- **Other Limitations:** Single Admin role, Linux Chromium browsers only, `Offer`/`Hire` transitions and `features/`/`performance/` out of current execution scope.

---

## 10. Quality Evaluation

- **Functional Stability:** All 40 documented behaviors—validation, persistence, document handling, search, deletion, and state transitions—performed accurately.
- **Requirement Coverage Distinction:**
  - **100.0% (20/20)** mapped coverage of documented requirements and **100.0% (40/40)** functional pass rate.
  - Does **not** imply 100% coverage of all OrangeHRM features, roles, or non-functional attributes.
- **Framework Maturity:** High maintainability via POM, strict Excel schema contracts, automated audit reconciliation, and zero-leak credential handling.

---

## 11. Conclusion

- Delivered a complete, reproducible STLC & QA automation framework for OrangeHRM Starter 5.9.1 Recruitment.
- Verified **47/47** E2E tests (**40/40** functional + **7/7** baseline) and **17/17** offline checks with clean database restoration and full auditability.
- Comprehensive reports ([final-testing-report.md](final-testing-report.md), [defect-analysis.md](defect-analysis.md), [quality-evaluation.md](quality-evaluation.md), [evidence-index.md](evidence-index.md)) are ready for academic review and final submission.
