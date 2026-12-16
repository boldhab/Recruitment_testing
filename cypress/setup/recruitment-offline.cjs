const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const XLSX = require("xlsx");
const { readExcel } = require("../../utils/excelReader");
const { buildCandidateCase, findExact, isTemporaryName, prerequisites, temporaryName } =
  require("../../utils/recruitmentData");
const { resolveEnvironment, requireRecordChanges } = require("../../utils/environment");
const { buildVacancyCase, indexVacancyCases, vacancySetupValues } = require("../../utils/vacancyData");
const {
  buildWorkflowCase, futureIsoDate, indexWorkflowCases, toApiInterviewTime
} = require("../../utils/recruitmentWorkflowData");

const runId = "019abcdef0123456";
const otherRunId = "ffffffffffffffff";
const base = "http://localhost/orangehrm";
const api = base + "/web/index.php/api/v2/";
const rows = readExcel("cypress/fixtures/candidates.xlsx");

function build(number, id = runId, length) {
  const caseId = `CAN-${String(number).padStart(2, "0")}`;
  return buildCandidateCase(rows.find((row) => row.caseId === caseId), id, length);
}

const ok = (data, total) => ({ status: 200, body: { data, meta: { total } } });

async function mockCypress(respond, allowed = true) {
  const calls = [];
  const cy = {
    requireRecordChanges: () => allowed ? Promise.resolve(true) : Promise.reject(new Error("disabled")),
    request(options) {
      calls.push(options);
      return Promise.resolve(respond(options));
    },
    task(task, values) {
      calls.push({ task, values });
      return Promise.resolve(null);
    },
    wrap(value) {
      return {
        then: (callback) => Promise.resolve(value).then(callback),
        async each(callback) {
          for (const item of value) {
            await callback(item);
          }
        }
      };
    }
  };
  const context = vm.createContext({
    cy, URL, Cypress: { config: () => base, expose: () => "local" }
  });
  const browserModule = (file) => new vm.SourceTextModule(fs.readFileSync(file, "utf8"), { context });
  const records = browserModule("cypress/support/recruitmentRecords.js");

  await records.link((specifier) => {
    if (specifier.endsWith("recruitmentData.js")) {
      return new vm.SyntheticModule(["findExact", "isTemporaryName"], function () {
        this.setExport("findExact", findExact);
        this.setExport("isTemporaryName", isTemporaryName);
      }, { context });
    }
    return browserModule("cypress/support/applicationUrl.js");
  });
  await records.evaluate();
  return { ...records.namespace, calls };
}

describe("Task 04A offline checks", () => {
  it("reconciles all 16 case IDs and requirements across Excel, TestLink and traceability", () => {
    const cases = readExcel("documentation/test-cases.xlsx").filter((row) => row["Case ID"].startsWith("CAN-"));
    const matrix = XLSX.readFile("documentation/traceability-matrix.xlsx");
    const traces = XLSX.utils.sheet_to_json(matrix.Sheets.Traceability)
      .filter((row) => row["Case ID"].startsWith("CAN-"));
    const xml = fs.readFileSync("documentation/testlink/test-cases/candidates.xml", "utf8");
    const definitions = [...xml.matchAll(/<testcase name="(CAN-\d+) - [^"]+">([\s\S]+?)<\/testcase>/g)];
    for (const source of [rows, cases, traces, definitions]) {
      assert.equal(source.length, 16);
    }
    definitions.forEach(([, id, definition], index) => {
      assert.equal(rows[index].caseId, id);
      assert.equal(cases[index]["Case ID"], id);
      assert.equal(traces[index]["Case ID"], id);
      assert.ok(definition.includes(`<doc_id>${cases[index]["Requirement ID"]}</doc_id>`));
      assert.equal(traces[index]["Requirement ID"], cases[index]["Requirement ID"]);
    });
  });

  it("preserves workbook validation inputs, known candidates, updates and search inputs", () => {
    assert.equal(build(3).firstName, "");
    assert.equal(build(4).lastName, "");
    assert.equal(build(5).email, "");
    assert.equal(build(6).email, "invalid-email");
    assert.equal(build(1).vacancy, prerequisites.vacancy.name);
    assert.equal(build(2).vacancy, "");
    assert.equal(build(9).status, "Application Initiated");
    assert.equal(build(10).lastName, runId);
    assert.equal(build(11).email, prerequisites.candidate.email);
    assert.equal(build(12).updatedEmail, `qa.updated+${runId}@example.com`);
    assert.equal(build(13).updatedEmail, `qa.persisted+${runId}@example.com`);
  });

  it("generates distinct bounded names and emails and resolves both fixture paths", () => {
    assert.notEqual(build(1).lastName, build(1, otherRunId).lastName);
    assert.notEqual(build(1).email, build(1, otherRunId).email);
    for (const row of rows) {
      const candidate = buildCandidateCase(row, runId);
      assert.ok(candidate.lastName.length <= 30);
      assert.ok(candidate.email.length <= 50);
    }
    assert.equal(build(16).firstName.length, 30);
    assert.equal(build(16, otherRunId, 31).firstName.length, 31);
    assert.throws(() => build(1, "invalid"), /run ID/);
    assert.throws(() => build(16, runId, 32), /limit/);
    assert.ok(isTemporaryName(temporaryName("QA Activate Vacancy", runId, 50)));
    assert.ok(!isTemporaryName(prerequisites.candidate.lastName));
    assert.match(fs.readFileSync(`cypress/fixtures/${build(14).document}`, "ascii"), /^%PDF-/);
    assert.match(fs.readFileSync(`cypress/fixtures/${build(15).document}`, "ascii"), /^<svg /);
  });

  it("requires exact prerequisite identity and rejects ambiguous records", () => {
    const record = { name: "QA Full Vacancy Task04A", id: 1 };
    assert.equal(findExact([record], { name: record.name }), record);
    assert.equal(findExact([record], { name: "QA Full" }), null);
    assert.throws(() => findExact([record, record], { name: record.name }), /Multiple/);
    assert.throws(() => findExact([record], {}), /identity/);
  });

  it("enforces local mutation approval, canonical base URL and current page", () => {
    const settings = { TARGET_ENV: "local", BASE_URL: base };
    const denied = resolveEnvironment(undefined, settings);
    assert.throws(() => requireRecordChanges(denied, base), /disabled/);
    assert.throws(() => resolveEnvironment(undefined, { ...settings, ALLOW_RECORD_CHANGES: true }), /APPROVED_MUTATION_URL/);
    assert.throws(() => resolveEnvironment(undefined, {
      ...settings, ALLOW_RECORD_CHANGES: true, APPROVED_MUTATION_URL: "http://localhost/testlink"
    }), /must match/);
    assert.throws(() => resolveEnvironment(undefined, { TARGET_ENV: "demo", ALLOW_RECORD_CHANGES: true }), /blocked/);
    const approved = resolveEnvironment(undefined, {
      ...settings, ALLOW_RECORD_CHANGES: true, APPROVED_MUTATION_URL: base
    });
    assert.throws(() => requireRecordChanges(approved, base, "http://localhost/testlink"), /outside/);
    assert.throws(() => requireRecordChanges(approved, "http://127.0.0.1/orangehrm"), /must match/);
    assert.equal(requireRecordChanges(approved, base, base + "/web/index.php/recruitment/viewCandidates"), true);
  });

  it("reads the next page, reuses a prerequisite and refuses a conflicting match", async () => {
    const { ensurePrerequisite, calls } = await mockCypress(({ qs }) =>
      qs.offset === 0 ? ok([{ id: 7, name: "Another vacancy" }], 2)
        : ok([{ id: 8, name: "QA vacancy", status: true }], 2));
    const options = { identity: { name: "QA vacancy" }, values: {}, matches: (record) => record.status };
    assert.equal((await ensurePrerequisite("vacancy", options)).id, 8);
    await assert.rejects(ensurePrerequisite("vacancy", { ...options, matches: () => false }), /differs/);
    assert.ok(calls.every(({ method }) => method === "GET"));
  });

  it("blocks network writes when mutations are disabled", async () => {
    const { TemporaryRecruitmentRecords, calls } = await mockCypress(() => assert.fail("Unexpected request"), false);
    await assert.rejects(new TemporaryRecruitmentRecords().create("candidate", build(1)), /disabled/);
    assert.equal(calls.length, 0);
  });

  it("audits a created candidate and cleans only its exact recorded ID once", async () => {
    const candidate = build(1);
    let changed = true;
    let deleted = false;
    const { TemporaryRecruitmentRecords, calls } = await mockCypress(({ method, body }) => {
      if (method === "POST") return ok({ ...body, id: 12 });
      if (method === "GET") {
        return deleted ? { status: 404 } :
          ok({ ...candidate, id: 12, firstName: changed ? "Different" : candidate.firstName });
      }
      deleted = true;
      return ok(body.ids.map(String));
    });
    const records = new TemporaryRecruitmentRecords();
    assert.throws(() => records.create("candidate", prerequisites.candidate), /generated QA name/);
    assert.throws(() => records.create("vacancy", {
      name: prerequisites.vacancy.name, lastName: candidate.lastName
    }), /generated QA name/);
    await records.create("candidate", candidate);
    await assert.rejects(records.cleanup(), /no longer matches/);
    changed = false;
    await records.cleanup();
    await records.cleanup();
    assert.deepEqual(calls.filter(({ method }) => method).map(({ method }) => method),
      ["POST", "GET", "GET", "DELETE", "GET"]);
    assert.equal(calls.find(({ task }) => task).values.scope, "temporary");
    assert.equal(calls.find(({ method }) => method === "DELETE").body.ids.join(","), "12");
    assert.ok(calls.every(({ method, url }) => !method || url.startsWith(api)));
  });

  it("refuses to delete a vacancy that has dependent candidates", async () => {
    const vacancy = { name: temporaryName("QA vacancy", runId, 50), id: 23 };
    const { TemporaryRecruitmentRecords, calls } = await mockCypress(({ url, method }) => {
      if (method === "DELETE") assert.fail("Unexpected delete");
      return url.endsWith("candidates") ? ok([{ id: 91 }], 1) : ok(vacancy);
    });
    const records = new TemporaryRecruitmentRecords();
    await records.create("vacancy", vacancy);
    await assert.rejects(records.cleanup(), /still has candidates/);
    assert.ok(calls.every(({ method }) => method !== "DELETE"));
  });

  it("records only a successful UI create response matching the generated candidate", async () => {
    const values = build(1);
    const { TemporaryRecruitmentRecords, calls } = await mockCypress(() => assert.fail("Unexpected request"));
    const records = new TemporaryRecruitmentRecords();
    const request = { url: api + "recruitment/candidates", method: "POST", body: values };
    const response = { statusCode: 200, body: { data: { ...values, id: 24 } } };
    assert.throws(() =>
      records.recordCandidateCreation({ request, response }, { ...values, email: "other@example.com" }),
    /temporary candidate/);
    const mismatched = { ...response, body: { data: { ...values, firstName: "Different", id: 24 } } };
    assert.throws(() => records.recordCandidateCreation({ request, response: mismatched }, values), /temporary candidate/);
    await records.recordCandidateCreation({ request, response }, values);
    assert.equal(calls[0].values.id, 24);

    // A defective submission missing a surname still needs an exact, test-owned identity.
    const missingLast = build(4);
    const submitted = { ...request, body: { ...missingLast, lastName: null } };
    const persisted = { ...response, body: { data: { ...missingLast, lastName: "", id: 25 } } };
    assert.throws(() => records.recordCandidateCreation({ request: submitted, response: persisted }, {
      ...missingLast, email: "qa.last@example.com"
    }), /temporary candidate/);
    await records.recordCandidateCreation({ request: submitted, response: persisted }, missingLast);
    assert.equal(calls[1].values.id, 25);
  });
});

describe("Task 05 vacancy checks", () => {
  const vacancyRows = readExcel("cypress/fixtures/vacancies.xlsx");
  const known = {
    jobTitle: { id: 3, title: prerequisites.jobTitle },
    manager: { empNumber: 4, ...prerequisites.employee },
    vacancy: prerequisites.vacancy
  };

  it("rejects missing, duplicated and unexpected vacancy cases and reconciles the requirement mappings", () => {
    const ids = [...indexVacancyCases(vacancyRows).keys()];
    const cases = readExcel("documentation/test-cases.xlsx").filter((row) => row["Case ID"].startsWith("VAC-"));
    const matrix = XLSX.readFile("documentation/traceability-matrix.xlsx");
    const traces = XLSX.utils.sheet_to_json(matrix.Sheets.Traceability)
      .filter((row) => row["Case ID"].startsWith("VAC-"));
    const xml = fs.readFileSync("documentation/testlink/test-cases/vacancies.xml", "utf8");
    const definitions = [...xml.matchAll(/<testcase name="(VAC-\d+) - [^"]+">([\s\S]+?)<\/testcase>/g)];
    assert.deepEqual(cases.map((row) => row["Case ID"]), ids);
    assert.deepEqual(traces.map((row) => row["Case ID"]), ids);
    assert.deepEqual(definitions.map(([, id]) => id), ids);
    definitions.forEach(([, , definition], index) => {
      const requirement = cases[index]["Requirement ID"];
      assert.equal(traces[index]["Requirement ID"], requirement);
      assert.ok(definition.includes(`<doc_id>${requirement}</doc_id>`));
    });
    assert.throws(() => indexVacancyCases(vacancyRows.slice(1)), /missing VAC-01/);
    assert.throws(() => indexVacancyCases([...vacancyRows, vacancyRows[0]]), /duplicate/);
    assert.throws(() => indexVacancyCases([{ ...vacancyRows[0], caseId: "VAC-13" }]), /unexpected/);
  });

  it("preserves workbook blanks, invalid count and search target without exposing credential placeholders", () => {
    const cases = indexVacancyCases(vacancyRows);
    const build = (id, run = runId) => buildVacancyCase(cases.get(id), known, run);
    for (const [id, field] of [
      ["VAC-02", "positions"], ["VAC-02", "description"], ["VAC-02", "active"],
      ["VAC-03", "vacancyName"], ["VAC-04", "jobTitle"], ["VAC-05", "hiringManager"]
    ]) {
      assert.equal(build(id)[field], "");
    }
    assert.equal(build("VAC-06").positions, "abc");
    assert.equal(buildVacancyCase(cases.get("VAC-07"), known).vacancyName, known.vacancy.name);
    assert.notEqual(build("VAC-01").vacancyName, build("VAC-01", otherRunId).vacancyName);
    assert.ok(build("VAC-01").vacancyName.length <= 50);
    assert.equal(build("VAC-10").active, true);
    assert.equal(build("VAC-11").active, false);
    assert.equal(vacancySetupValues(build("VAC-10"), known, { status: false }).isPublished, false);
    assert.throws(() =>
      buildVacancyCase({ ...cases.get("VAC-01"), jobTitle: "${ADMIN_PASSWORD}" }, known, runId), /ADMIN_PASSWORD/);
  });

  it("audits one matching UI save and blocks unregistered, changed or dependent vacancies from UI deletion", async () => {
    const vacancy = { name: temporaryName("QA vacancy", runId, 50), id: 26 };
    let current = { ...vacancy };
    let dependencies = [{ id: 45 }];
    const { TemporaryRecruitmentRecords, calls } = await mockCypress(({ url, qs }) => {
      if (url.endsWith("candidates")) {
        assert.equal(qs.vacancyId, vacancy.id);
        return ok(dependencies);
      }
      return current ? ok(current) : { status: 404 };
    });
    const records = new TemporaryRecruitmentRecords();
    const request = { url: api + "recruitment/vacancies", method: "POST", body: { name: vacancy.name } };
    const response = { statusCode: 200, body: { data: vacancy } };
    const deny = () => assert.fail("Unexpected UI deletion");
    assert.throws(() => records.deleteVacancy(vacancy.id, deny), /registered/);
    assert.throws(() => records.recordVacancyCreation(
      { request: { ...request, url: request.url.replace("localhost", "example.com") }, response }, vacancy.name
    ), /successful local create/);
    await records.recordVacancyCreation({ request, response }, vacancy.name);
    await records.recordVacancyCreation({ request, response }, vacancy.name);
    assert.equal(calls.filter(({ task }) => task === "recordRecruitmentCreation").length, 1);
    await assert.rejects(records.deleteVacancy(vacancy.id, deny), /still has candidates/);
    dependencies = [];
    current.name = "Different vacancy";
    await assert.rejects(records.deleteVacancy(vacancy.id, deny), /no longer matches/);
    current.name = vacancy.name;
    await assert.rejects(records.deleteVacancy(vacancy.id, () => [27]), /did not confirm/);
    await records.deleteVacancy(vacancy.id, (record) => {
      assert.equal(record.id, vacancy.id);
      current = null;
      return [vacancy.id];
    });
    await records.cleanup();
    assert.equal(calls.filter(({ task }) => task === "recordRecruitmentDeletion").length, 1);
  });

  it("requires proof of ownership to register a vacancy unexpectedly saved without a name", async () => {
    const { TemporaryRecruitmentRecords, calls } = await mockCypress(() => assert.fail("Unexpected request"));
    const registry = new TemporaryRecruitmentRecords();
    const interception = {
      request: { method: "POST", url: api + "recruitment/vacancies",
        body: { name: "", jobTitleId: 3, employeeId: 4 } },
      response: { statusCode: 200, body: { data: { id: 27, name: "", jobTitle: { id: 3 }, hiringManager: { id: 4 } } } }
    };
    const proof = { existingIds: [], jobTitleId: 3, employeeId: 4 };
    assert.throws(() => registry.recordVacancyCreation(interception, ""), /successful local create/);
    assert.throws(() => registry.recordVacancyCreation(
      interception, "", { ...proof, existingIds: [27] }
    ), /successful local create/);
    assert.throws(() => registry.recordVacancyCreation(
      interception, "", { ...proof, employeeId: 5 }
    ), /successful local create/);
    await registry.recordVacancyCreation(interception, "", proof);
    assert.deepEqual(calls.map(({ values }) => values.id), [27]);
  });
});

describe("Task 06 recruitment workflow checks", () => {
  const workflowRows = readExcel("cypress/fixtures/recruitment-workflow.xlsx");
  const known = {
    jobTitle: { id: 1, title: prerequisites.jobTitle },
    manager: { empNumber: 2, ...prerequisites.employee },
    vacancy: prerequisites.vacancy
  };

  it("reconciles all 6 workflow cases across Excel, TestLink and traceability", () => {
    const ids = [...indexWorkflowCases(workflowRows).keys()];
    const cases = readExcel("documentation/test-cases.xlsx").filter((row) => row["Case ID"].startsWith("REC-"));
    const matrix = XLSX.readFile("documentation/traceability-matrix.xlsx");
    const traces = XLSX.utils.sheet_to_json(matrix.Sheets.Traceability)
      .filter((row) => row["Case ID"].startsWith("REC-"));
    const xml = fs.readFileSync("documentation/testlink/test-cases/recruitment-workflow.xml", "utf8");
    const definitions = [...xml.matchAll(/<testcase name="(REC-\d+) - [^"]+">([\s\S]+?)<\/testcase>/g)];
    assert.deepEqual(ids, ["REC-01", "REC-02", "REC-03", "REC-04", "REC-05", "REC-06"]);
    assert.deepEqual(cases.map((row) => row["Case ID"]), ids);
    assert.deepEqual(traces.map((row) => row["Case ID"]), ids);
    assert.deepEqual(definitions.map(([, id]) => id), ids);
    definitions.forEach(([, , definition], index) => {
      const requirement = cases[index]["Requirement ID"];
      assert.equal(traces[index]["Requirement ID"], requirement);
      assert.ok(definition.includes(`<doc_id>${requirement}</doc_id>`));
    });
    assert.throws(() => indexWorkflowCases(workflowRows.slice(1)), /missing REC-01/);
    assert.throws(() => indexWorkflowCases([...workflowRows, workflowRows[0]]), /duplicate/);
    assert.throws(() => indexWorkflowCases([{ ...workflowRows[0], caseId: "REC-07" }]), /unexpected/);
  });

  it("builds bounded identities, future dates and 24-hour API interview times", () => {
    const cases = indexWorkflowCases(workflowRows);
    const reference = new Date(2026, 11, 15);
    const rec02 = buildWorkflowCase(cases.get("REC-02"), known, runId, reference);
    const rec05 = buildWorkflowCase(cases.get("REC-05"), known, runId, reference);
    assert.equal(rec02.vacancy, prerequisites.vacancy.name);
    assert.equal(rec02.interviewer, "QA Task04A Manager");
    assert.equal(rec02.interviewDate, "2026-12-20");
    assert.equal(rec02.apiInterviewTime, "10:00");
    assert.equal(rec05.interviewDate, "2026-12-22");
    assert.equal(rec05.apiInterviewTime, "14:30");
    assert.equal(futureIsoDate(2, new Date(2026, 11, 30)), "2027-01-01");
    assert.equal(toApiInterviewTime("12:15 PM"), "12:15");
    assert.equal(toApiInterviewTime("12:05 AM"), "00:05");
    assert.throws(() => toApiInterviewTime("14:30"), /Invalid interviewTime/);
    for (const row of workflowRows) {
      const built = buildWorkflowCase(row, known, runId, reference);
      assert.ok(isTemporaryName(built.lastName));
      assert.ok(built.lastName.length <= 30);
      assert.ok(built.email.length <= 50);
    }
  });

  it("restricts workflow setup helpers to test-owned candidate IDs", async () => {
    const { TemporaryRecruitmentRecords, calls } = await mockCypress(({ method, body }) => {
      if (method === "POST") return ok({ ...body, id: 55 });
      return ok({ id: 55 });
    });
    const records = new TemporaryRecruitmentRecords();
    assert.throws(() => records.shortlistCandidate(1, "deny"), /registered by this test/);
    assert.throws(() => records.scheduleCandidateInterview(1, {}), /registered by this test/);
    await records.create("candidate", {
      firstName: "QA",
      lastName: temporaryName("Workflow", runId),
      email: `qa.wf+${runId}@example.com`
    });
    await records.shortlistCandidate(55, "Setup note");
    await records.scheduleCandidateInterview(55, { interviewName: "Tech" });
    assert.equal(calls.filter(({ method }) => method === "PUT")[0].url, `${api}recruitment/candidates/55/shortlist`);
    assert.equal(calls.filter(({ method }) => method === "POST")[1].url, `${api}recruitment/candidates/55/shedule-interview`);
  });
});
