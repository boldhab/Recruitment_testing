# Recruitment test data management

Task 04A uses the OrangeHRM Starter 5.9.1 administrator session at `http://localhost/orangehrm`. The 16 candidate cases are defined in the [TestLink export](testlink/test-cases/candidates.xml) and [test case workbook](test-cases.xlsx), and mapped in the [traceability workbook](traceability-matrix.xlsx). Data comes from [candidates.xlsx](../cypress/fixtures/candidates.xlsx) and [vacancies.xlsx](../cypress/fixtures/vacancies.xlsx).

## Prerequisites

| Cases | Data and setup |
| --- | --- |
| CAN-01 | Unique `QA Candidate` details and the active `${TEST_VACANCY}`. |
| CAN-02 | Unique `QA Required` details. Fill first name, last name and email only. Application date is populated by default. |
| CAN-03–06 | Use the workbook's blank first name, blank last name, blank email and `invalid-email` respectively. Keep the other required inputs valid. |
| CAN-07–09 | Known candidate linked to the active vacancy with the initial status. Use the known name, vacancy and status for their respective filters. |
| CAN-10 | Search `QANonexistent` with the generated `${RUN_ID}`. The documented outcome allows the absence of an autocomplete suggestion. |
| CAN-11 | Known candidate with the recorded first name, last name, email and vacancy. |
| CAN-12–13 | Create an independent test-owned candidate for each case from the `Update` and `Persistence` rows. Use their respective `updatedEmail` values. |
| CAN-14 | Test-owned `QA Upload` candidate and the small synthetic [resume.pdf](../cypress/fixtures/documents/resume.pdf). |
| CAN-15 | Test-owned `QA InvalidFile` candidate and the harmless [unsupported.svg](../cypress/fixtures/documents/unsupported.svg). |
| CAN-16 | Generate a first name of 30 characters and a separate 31-character attempt. Keep the other mandatory values unique and valid. |

The installed registration rules require first name, last name and email. Names allow up to 30 characters, email up to 50, and the vacancy is optional. The Add Candidate vacancy selector requests active vacancies. Resume MIME types correspond to TXT, RTF, PDF, DOC, ODT and DOCX, up to 1 MiB. The live status endpoint returned Application Initiated, Shortlisted, Rejected, Interview Scheduled, Interview Passed, Interview Failed, Job Offered, Offer Declined and Hired.

## Persistent synthetic records

| Record | Planned values |
| --- | --- |
| Job title | `QA Task04A Recruitment Specialist` |
| Hiring manager | Current PIM employee `QA Task04A Manager`, employee ID `QAT04A01`. No login account is needed. |
| Active vacancy | `QA Full Vacancy Task04A`, assigned to the employee and title above. Use the two positions, active setting and `QA recruitment vacancy` description from VAC-01, with publishing disabled. |
| Known candidate | `QA Task04A Known`, `qa.task04a.known@example.com`, assigned to the active vacancy with status `Application Initiated`. |

An inactive vacancy is required by VAC-10, which calls for a disposable, test-owned vacancy. Use the VAC-10 row's `QA Activate Vacancy`, one position and the same job title and manager, with the initial active setting set to false to satisfy the documented precondition. Generate the vacancy name with `temporaryName("QA Activate Vacancy", runId, 50)`. The worksheet's true value is the expected post-activation state. CAN-01 through CAN-16 only require the active vacancy above.

## Generation and cleanup

Load raw candidate rows with the existing `readExcel` task and call `buildCandidateCase(row, runId)` with a fresh `cy.task("recruitmentRunId")` ID for each test attempt or extra candidate. The helper preserves workbook blanks and invalid input, substitutes prerequisite and file placeholders, and tags temporary surnames and valid email local parts. Pass `31` as the third argument for the over-limit first-name attempt. Keep the generated surname stable when editing a temporary candidate.

Use a fresh `TemporaryRecruitmentRecords` instance for each test. Create temporary prerequisites through its `create` method to register the server-returned ID. When a later test saves via the UI, check the page mutation guard before submitting and call `recordCandidateCreation(interception, values)` with the successful create interception before checking subsequent requests such as the attachment upload. Candidate cleanup uses exact ID and name and runs before vacancy cleanup. Vacancy cleanup checks for linked candidates. The cleanup hook needs a local authenticated page and the same mutation authorization. Existing records and persistent prerequisites stay outside this cleanup registry. Each successful API creation writes its type, scope and ID to `reports/runs/<run>/recruitment-records.jsonl`. Review the audit manually after an interrupted run, especially if a request was interrupted before its ID was returned.

## Local setup and verification

Follow the [local environment guide](local-environment-setup.md) to start Apache and MariaDB and configure the ignored `cypress.env.json`. Use `TARGET_ENV=local`, `BASE_URL=http://localhost/orangehrm` and local administrator credentials. Keep `ALLOW_RECORD_CHANGES=false` for the inventory, selector check and 13-test regression.

```bash
npm test -- --env ALLOW_RECORD_CHANGES=false --config specPattern=cypress/setup/recruitment-preflight.cy.js
npm test -- --env ALLOW_RECORD_CHANGES=false --spec cypress/e2e/excel-reader.cy.js,cypress/e2e/smoke.cy.js,cypress/e2e/local-navigation.cy.js,cypress/e2e/authentication.cy.js
```

After explicit approval, the operator can set `ALLOW_RECORD_CHANGES=true` and `APPROVED_MUTATION_URL=http://localhost/orangehrm` in the ignored local file. Run the provisioning spec from one checkout through the lock below. It checks exact identities before creating anything, reuses matching prerequisites and stops on conflicting data. An interrupted setup can be rerun through the same lock. Set the mutation flag back to false when finished.

```bash
mkdir -p reports/runs
flock -n reports/runs/.task04a-seed.lock npm test -- --config specPattern=cypress/setup/recruitment-seed.cy.js
```

Run the ten offline checks from the repository root.

```bash
node --experimental-vm-modules node_modules/mocha/bin/mocha.js cypress/setup/recruitment-offline.cjs \
  --reporter mochawesome --reporter-option "reportDir=reports/runs/task04a-offline-$(date -u +%Y%m%dT%H%M%SZ),reportFilename=index,inlineAssets=true"
```

Mochawesome writes a separate `index.html` under `reports/runs/<run>/` for each completed Cypress run. Preflight saves `recruitment-inventory.json` in its run directory. Seeding saves `recruitment-prerequisites.json` for both new and reused records. Compare the ID files across invocations and check that the rerun has no creation audit.

## Actual results on 9 December 2026

Before seeding, the local API returned one current employee (employee number `1`) and zero job titles, hiring managers, vacancies, or candidates. The preflight verified the Candidates and Vacancies tabs, the candidate first name, last name, email, vacancy, resume and Save controls, and the vacancy name, job title, hiring manager, Active and Save controls. [Preflight report](../reports/runs/2026-12-09T07-04-52-150Z-98b6a44b/index.html) · [Initial inventory](../reports/runs/2026-12-09T07-04-52-150Z-98b6a44b/recruitment-inventory.json)

| Created prerequisite | OrangeHRM identifier |
| --- | --- |
| QA Task04A Recruitment Specialist | Job title ID `1` |
| QA Task04A Manager | Employee number `2`, employee ID `QAT04A01` |
| QA Full Vacancy Task04A | Vacancy ID `1`, active and unpublished |
| QA Task04A Known | Candidate ID `1`, linked to vacancy ID `1`, Application Initiated |

The first seed run created all four records. The second run reused the same four IDs and wrote no creation audit. The inventory after the rerun contained one job title, two employees, one hiring manager, one active vacancy and one candidate. Apache logged four successful POSTs to the seed endpoints across both runs. [First seed report](../reports/runs/2026-12-09T07-05-18-470Z-8301a9f5/index.html) · [Creation audit](../reports/runs/2026-12-09T07-05-18-470Z-8301a9f5/recruitment-records.jsonl) · [Repeat seed report](../reports/runs/2026-12-09T07-06-19-834Z-64eb6b68/index.html) · [Repeat IDs](../reports/runs/2026-12-09T07-06-19-834Z-64eb6b68/recruitment-prerequisites.json) · [Final inventory](../reports/runs/2026-12-09T07-06-19-834Z-64eb6b68/recruitment-inventory-after.json)

All 10 offline checks passed. Mocked requests verified that cleanup refuses changed identities and vacancies with dependent candidates, and that it deletes only the exact recorded ID once. Task 04A created only the approved persistent records. Live deletion and resume uploads were verified later in Task 04B. [Offline Mochawesome report](../reports/runs/task04a-offline-20261209T065815Z/index.html)

All 13 baseline tests passed with mutation disabled for the run. Chrome stalled during authenticated navigation. The completed browser runs used Cypress 16.5.0 with bundled Electron 150. OrangeHRM and TestLink both returned HTTP 200 before and after verification. [Regression report](../reports/runs/2026-12-09T07-04-09-544Z-b30051a1/index.html)

## Running the Task 04B candidate suite

The candidate suite discovers the four persistent records through exact local API lookups. Run the disposable safety check before enabling cleanup on a new installation. Each candidate case owns an independent cleanup registry. A UI save is recorded from its successful response, and the teardown checks captured successes before cleaning up when a later assertion fails. Updates keep the recorded first and last names stable, so changing an email leaves the ownership check intact. A deleted record must be absent on a follow-up API read. Creation and verified deletion go to `recruitment-records.jsonl` and `recruitment-deletions.jsonl` in the run directory.

With the manually approved local mutation settings, run the disposable proof and the candidate suite. The baseline and authentication suite uses a per-run mutation override to preserve its read-only requirement.

```bash
npm exec -- cypress run --browser electron --config specPattern=cypress/setup/candidate-safety.cy.js
npm exec -- cypress run --browser electron --spec cypress/e2e/candidates.cy.js
npm exec -- cypress run --browser electron --env ALLOW_RECORD_CHANGES=false --spec cypress/e2e/excel-reader.cy.js,cypress/e2e/smoke.cy.js,cypress/e2e/local-navigation.cy.js,cypress/e2e/authentication.cy.js
npm exec -- cypress run --browser electron --env ALLOW_RECORD_CHANGES=false --config specPattern=cypress/setup/candidate-safety.cy.js
```

The final safety run inventories persistent records and candidate IDs with the disposable step skipped. Compare its inventory with the initial safety report and reconcile the creation and deletion audits. The [Task 04B results](test-summary-report.md#candidate-management-functional-test-results) record the browser, case results and evidence.

## Running the Task 05 vacancy suite

The [vacancy fixture](../cypress/fixtures/vacancies.xlsx) supplies 12 case IDs, names, job titles, managers, position counts, descriptions, active settings and expected outcome codes. The suite loads it through the existing Node-side `readExcel` task and rejects missing, duplicate or unexpected case IDs. The resolver receives only the three supported prerequisite values. Empty cells and the VAC-06 input `abc` are preserved. VAC-07 searches for the exact persistent vacancy. Each case that needs a temporary vacancy name receives a fresh run suffix.

VAC-01 and VAC-02 create vacancies through the form. VAC-02 leaves the optional fields and switches untouched to verify the installed defaults, including the enabled publication switch. Other temporary vacancies are unpublished. VAC-08 and VAC-09 each start with a blank description and apply their own Excel description. VAC-10 starts inactive and VAC-11 starts active. Their Excel flags specify the final state. The list displays inactive vacancies as **Closed**.

Each case owns a fresh cleanup registry. UI creation is registered from its successful response before verifying persisted details. Teardown also processes captured create responses after a test assertion fails. The documented edits keep the generated name stable. The test checks the ID and name on updates, and an unexpected identity change causes cleanup to refuse deletion. VAC-12 uses the row's Delete action and confirmation dialog. Both that action and API teardown check the registered ID, exact name and absence of linked candidates. The UI deletion intercept rejects any request containing an ID other than the registered one. Both paths verify absence by ID and write a deletion audit. Compare the creation and deletion audits against the final inventory to identify any records that need investigation.

Run the disposable vacancy proof first against the approved local target. Use headed Chrome for the vacancy UI workflow. In Electron, the VAC-12 confirmation overlay stayed transparent through the visibility timeout. For the combined regression, run the mutation-enabled Candidate and Vacancy specs in one invocation and the read-only baseline and authentication specs in another. The last invocation inventories the persistent records and all vacancy and candidate IDs with mutations disabled. If the launching terminal defines `ELECTRON_RUN_AS_NODE`, unset it for Cypress.

```bash
npm exec -- cypress run --browser electron --env ALLOW_RECORD_CHANGES=true --config specPattern=cypress/setup/vacancy-safety.cy.js
npm exec -- cypress run --browser chrome --headed --env ALLOW_RECORD_CHANGES=true --spec cypress/e2e/vacancies.cy.js
npm exec -- cypress run --browser chrome --headed --env ALLOW_RECORD_CHANGES=true --spec cypress/e2e/candidates.cy.js,cypress/e2e/vacancies.cy.js
npm exec -- cypress run --browser electron --env ALLOW_RECORD_CHANGES=false --spec cypress/e2e/excel-reader.cy.js,cypress/e2e/smoke.cy.js,cypress/e2e/local-navigation.cy.js,cypress/e2e/authentication.cy.js
npm exec -- cypress run --browser electron --env ALLOW_RECORD_CHANGES=false --config specPattern=cypress/setup/vacancy-safety.cy.js
```

The run directory contains the Mochawesome report, `recruitment-records.jsonl`, `recruitment-deletions.jsonl` and the case evidence where applicable. VAC-03 through VAC-06 capture the validation text, mutation request count and exact search matches before and after submitting. VAC-12 records the deletion and absence checks. The safety spec saves `vacancy-inventory.json` for comparison before and after execution.

## Running the Task 06 recruitment workflow suite

The [recruitment workflow fixture](../cypress/fixtures/recruitment-workflow.xlsx) defines six independent test rows (`REC-01` through `REC-06`) with case IDs, synthetic candidate identities, placeholder-driven vacancy (`${TEST_VACANCY}`) and interviewer (`${HIRING_MANAGER}`) references, initial/expected statuses, interview titles, positive `dateOffsetDays` values, `hh:mm AM/PM` interview times, notes and expected outcome codes. The [workflow data helper](../utils/recruitmentWorkflowData.js) validates the workbook, generates unique bounded run-tagged identities (`QA<runId>`), computes valid future `YYYY-MM-DD` interview dates dynamically from `dateOffsetDays`, and derives 24-hour API interview times (`HH:mm`).

Every workflow test creates its own temporary candidate linked to `QA Full Vacancy Task04A` through `TemporaryRecruitmentRecords.create("candidate", ...)`, leaving the shared persistent candidate `QA Task04A Known` (ID `1`) untouched in `Application Initiated`. Precondition setup transitions for `REC-02`, `REC-04` and `REC-05` (`shortlistCandidate` and `scheduleCandidateInterview`) require the candidate ID to be registered in the test's `TemporaryRecruitmentRecords` instance and enforce `cy.requireRecordChanges({ checkPage: true })`. Teardown in `afterEach` records any failure evidence (`<CASE>-failure.json`) and deletes all temporary candidates created by that test regardless of their final workflow state, verifying HTTP 404 on follow-up read-back and logging deletions to `recruitment-deletions.jsonl`.

```bash
npx cypress run --spec "cypress/e2e/recruitment-workflow.cy.js"
npx cypress run --browser chrome --headed --env ALLOW_RECORD_CHANGES=true --spec "cypress/e2e/candidates.cy.js,cypress/e2e/vacancies.cy.js,cypress/e2e/recruitment-workflow.cy.js"
npx cypress run --browser electron --env ALLOW_RECORD_CHANGES=false --spec "cypress/e2e/excel-reader.cy.js,cypress/e2e/smoke.cy.js,cypress/e2e/local-navigation.cy.js,cypress/e2e/authentication.cy.js"
npx cypress run --browser electron --env ALLOW_RECORD_CHANGES=false --config specPattern=cypress/setup/vacancy-safety.cy.js
```

Run the expanded 17 offline verification checks with Mocha:

```bash
node --experimental-vm-modules node_modules/mocha/bin/mocha.js cypress/setup/recruitment-offline.cjs
```
