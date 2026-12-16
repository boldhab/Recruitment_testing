# Project Evidence Index — OrangeHRM Recruitment QA Project

This index catalogs all verified execution reports, structured JSON evidence, cleanup audit logs, database inventory snapshots, and TestLink XML exports stored in the repository. All paths are verified on disk and free of credentials, tokens, or sensitive configuration.

> [!NOTE]
> Failure PNG screenshots are disabled (`screenshotOnRunFailure: false`) in functional specs because headless Electron 150 timed out on `cy.screenshot()` (`DEF-06`). Consequently, `cypress/screenshots/` contains no PNG files, and per-case verification is recorded through Mochawesome HTML/JSON reports and structured `.json` evidence artifacts.

---

## 1. Latest Verified Regression Reports (Task 07 — Dec 15, 2026)

| Category | Scope | Result | Browser / Mode | Report Artifacts |
|---|---|---|---|---|
| **Read-Only Regression** | Baseline (`7`: `excel-reader`, `smoke`, `local-navigation`) + Authentication (`6`: `AUTH-01`–`06`) | **13/13 passed** | Electron 150 (headless), `ALLOW_RECORD_CHANGES=false` | [HTML Report](../reports/runs/2026-12-15T12-03-01-237Z-dce15b9b/index.html) · [JSON Report](../reports/runs/2026-12-15T12-03-01-237Z-dce15b9b/index.json) |
| **Functional Regression (Verified Pass)** | Candidate (`16`: `CAN-01`–`16`), Vacancy (`12`: `VAC-01`–`12`), Workflow (`6`: `REC-01`–`06`) | **34/34 passed** | Chrome 158 (headless), `ALLOW_RECORD_CHANGES=true` | [HTML Report](../reports/runs/2026-12-15T12-27-03-667Z-92e27f59/index.html) · [JSON Report](../reports/runs/2026-12-15T12-27-03-667Z-92e27f59/index.json) |
| **Vacancy Focused Verification** | Vacancy Management (`VAC-01`–`12`) | **12/12 passed** | Chrome 158 (headless), `ALLOW_RECORD_CHANGES=true` | [HTML Report](../reports/runs/2026-12-15T12-23-10-528Z-25b36d3b/index.html) · [JSON Report](../reports/runs/2026-12-15T12-23-10-528Z-25b36d3b/index.json) |

---

## 2. Per-Case JSON Evidence (from Verified Run `92e27f59`)

| Case ID | Verified Evidence Summary | File |
|---|---|---|
| `VAC-03` | Vacancy Name `"Required"` validation, `0` create requests, matching IDs unchanged | [VAC-03.json](../reports/runs/2026-12-15T12-27-03-667Z-92e27f59/VAC-03.json) |
| `VAC-04` | Job Title `"Required"` validation, `0` create requests, matching IDs unchanged | [VAC-04.json](../reports/runs/2026-12-15T12-27-03-667Z-92e27f59/VAC-04.json) |
| `VAC-05` | Hiring Manager `"Required"` validation, `0` create requests, matching IDs unchanged | [VAC-05.json](../reports/runs/2026-12-15T12-27-03-667Z-92e27f59/VAC-05.json) |
| `VAC-06` | Invalid Position Count (`"abc"`) validation `"Should be a numeric value"`, `0` create requests | [VAC-06.json](../reports/runs/2026-12-15T12-27-03-667Z-92e27f59/VAC-06.json) |
| `VAC-12` | UI deletion of disposable vacancy ID `69`, `0` dependent candidates, absent by ID and search | [VAC-12.json](../reports/runs/2026-12-15T12-27-03-667Z-92e27f59/VAC-12.json) |
| `REC-01` | Candidate `63`: `Application Initiated` -> `Shortlist` -> `Shortlisted` (`persisted: true`) | [REC-01.json](../reports/runs/2026-12-15T12-27-03-667Z-92e27f59/REC-01.json) |
| `REC-02` | Candidate `64`: `Shortlisted` -> `Interview Scheduled` (`interviewId: 16`, `2026-12-20`, `10:00`) | [REC-02.json](../reports/runs/2026-12-15T12-27-03-667Z-92e27f59/REC-02.json) |
| `REC-03` | Candidate `65`: `Application Initiated` -> `Reject` -> `Rejected` (`persisted: true`) | [REC-03.json](../reports/runs/2026-12-15T12-27-03-667Z-92e27f59/REC-03.json) |
| `REC-04` | Candidate `66`: `Interview Scheduled` (`interviewId: 17`) -> `Interview Passed` (`Reject`, `Schedule Interview`, `Offer Job`) | [REC-04.json](../reports/runs/2026-12-15T12-27-03-667Z-92e27f59/REC-04.json) |
| `REC-05` | Candidate `67`: `Interview Scheduled` (`interviewId: 18`) -> `Interview Failed` (`Reject` only) | [REC-05.json](../reports/runs/2026-12-15T12-27-03-667Z-92e27f59/REC-05.json) |
| `REC-06` | Candidate `68`: verified exact allowed/disallowed transition sets across 5 workflow statuses | [REC-06.json](../reports/runs/2026-12-15T12-27-03-667Z-92e27f59/REC-06.json) |

---

## 3. Cleanup Audits & Post-Regression Database Inventories

| Artifact | Purpose | Outcome | File |
|---|---|---|---|
| **Regression Creation Audit** | Records all 19 temporary IDs created in run `92e27f59` (`candidate:57–68`, `vacancy:63–69`) | `19` created | [recruitment-records.jsonl](../reports/runs/2026-12-15T12-27-03-667Z-92e27f59/recruitment-records.jsonl) |
| **Regression Deletion Audit** | Records HTTP 404 verified deletions for run `92e27f59` | `19` deleted (`0` unreconciled) | [recruitment-deletions.jsonl](../reports/runs/2026-12-15T12-27-03-667Z-92e27f59/recruitment-deletions.jsonl) |
| **Final Candidate Inventory** | Read-only snapshot (`candidate-safety.cy.js`, `ALLOW_RECORD_CHANGES=false`) | Only `candidateIds: [1]` (`QA Task04A Known`) + persistent prerequisites | [HTML](../reports/runs/2026-12-15T12-37-48-011Z-1f3902f1/index.html) · [candidate-inventory.json](../reports/runs/2026-12-15T12-37-48-011Z-1f3902f1/candidate-inventory.json) |
| **Final Vacancy Inventory** | Read-only snapshot (`vacancy-safety.cy.js`, `ALLOW_RECORD_CHANGES=false`) | Only `vacancyIds: [1]`, `candidateIds: [1]` + persistent prerequisites | [HTML](../reports/runs/2026-12-15T12-38-27-658Z-f70cff81/index.html) · [vacancy-inventory.json](../reports/runs/2026-12-15T12-38-27-658Z-f70cff81/vacancy-inventory.json) |

---

## 4. Diagnostic Failure Evidence (Preserved)

| Issue / Run | Browser / Mode | Result | Artifact |
|---|---|---|---|
| **Task 07 Initial Headed Chrome Regression** (`VAC-12` `Element.checkVisibility()` timeout) | Chrome 158 (headed) | `33/34` passed, `1` failed (`19/19` records cleaned) | [HTML](../reports/runs/2026-12-15T12-05-10-973Z-6e2dc37a/index.html) · [JSON](../reports/runs/2026-12-15T12-05-10-973Z-6e2dc37a/index.json) |
| **Task 07 Headed Chrome Vacancy Rerun** (`VAC-12` reproduction) | Chrome 158 (headed) | `11/12` passed, `1` failed (`7/7` records cleaned) | [HTML](../reports/runs/2026-12-15T12-18-44-160Z-ce15ef39/index.html) · [JSON](../reports/runs/2026-12-15T12-18-44-160Z-ce15ef39/index.json) |
| **Task 05 Electron Overlay Diagnostic** (`.oxd-overlay` `fade-enter-from` opacity `0`) | Electron 150 | `0/1` (`VAC-12` overlay diagnostic) | [HTML](../reports/runs/2026-12-09T08-19-13-671Z-c675add3/index.html) · [JSON](../reports/runs/2026-12-09T08-19-13-671Z-c675add3/index.json) |
| **Task 04B Headless Chrome Navigation Log** (`local-navigation.cy.js` 75s stall) | Chrome 158 (headless) | `SIGTERM` after 75s | [chrome-navigation.log](../reports/runs/task04b-combined-20261209/chrome-navigation.log) |

---

## 5. Historical Milestone Reports (Tasks 02–06)

- **Baseline Excel & Smoke Reports:** [excel-integration/index.html](../reports/evidence/excel-integration/index.html), [reports/mochawesome/index.html](../reports/mochawesome/index.html)
- **Task 04A Local Setup & Auth Regression:** [2026-12-08T11-00-31-283Z-9d5bb007](../reports/runs/2026-12-08T11-00-31-283Z-9d5bb007/index.html), [task04a-offline-20261209T065815Z](../reports/runs/task04a-offline-20261209T065815Z/index.html), [2026-12-09T07-05-18-470Z-8301a9f5 (seed)](../reports/runs/2026-12-09T07-05-18-470Z-8301a9f5/index.html)
- **Task 04B Candidate Combined Regression (29/29):** [task04b-combined-20261209](../reports/runs/task04b-combined-20261209/index.html)
- **Task 05 Vacancy Combined Regression (41/41) & Offline (14/14):** [task05-combined-20261209](../reports/runs/task05-combined-20261209/index.html), [task05-offline-verified-20261209](../reports/runs/task05-offline-verified-20261209/index.html)
- **Task 06 Workflow Focused (6/6) & Chrome Regression (34/34):** [2026-12-15T11-22-31-041Z-d906feb6](../reports/runs/2026-12-15T11-22-31-041Z-d906feb6/index.html), [2026-12-15T11-26-13-693Z-9b62804c](../reports/runs/2026-12-15T11-26-13-693Z-9b62804c/index.html), [2026-12-15T11-35-02-175Z-d3e9c5a6](../reports/runs/2026-12-15T11-35-02-175Z-d3e9c5a6/index.html)

---

## 6. TestLink & Specification Artifacts

### Available Repository Artifacts
- **Requirement Specifications (XML):** [candidates.xml](testlink/requirements/candidates.xml), [vacancies.xml](testlink/requirements/vacancies.xml), [recruitment-workflow.xml](testlink/requirements/recruitment-workflow.xml)
- **Test Case Exports (XML):** [authentication.xml](testlink/test-cases/authentication.xml), [candidates.xml](testlink/test-cases/candidates.xml), [vacancies.xml](testlink/test-cases/vacancies.xml), [recruitment-workflow.xml](testlink/test-cases/recruitment-workflow.xml)
- **Workbooks:** [test-cases.xlsx](test-cases.xlsx) (`40` cases, `62` steps), [traceability-matrix.xlsx](traceability-matrix.xlsx) (`20` requirements, `40` cases), [traceability-matrix.md](traceability-matrix.md)

### Optional Manual Screenshot Slots (Not Stored in Repository)
If the final academic submission package requires visual captures from the student's local TestLink or OrangeHRM UI, insert exported images externally (outside credentialed views) for:
1. `[Manual Slot 1]` TestLink project specification and requirement tree (`REQ-AUTH-*`, `REQ-CAN-*`, `REQ-VAC-*`, `REQ-REC-*`).
2. `[Manual Slot 2]` TestLink test execution summary showing student-recorded `Passed` statuses for the 40 test cases.
3. `[Manual Slot 3]` OrangeHRM local instance (`http://localhost/orangehrm`) Candidates / Vacancies / Application Stage UI views.
