import { applicationUrl } from "./applicationUrl.js";
import { findExact, isTemporaryName } from "../../utils/recruitmentData.js";

const routes = {
  candidate: "recruitment/candidates",
  vacancy: "recruitment/vacancies",
  jobTitle: "admin/job-titles",
  employee: "pim/employees",
  hiringManager: "recruitment/hiring-managers",
  status: "recruitment/candidates/statuses"
};

export function requireLocalRecruitmentTarget() {
  if (Cypress.expose("targetEnvironment") !== "local" ||
      Cypress.config("baseUrl") !== "http://localhost/orangehrm") {
    throw new Error("Recruitment test data operations require http://localhost/orangehrm.");
  }
}

function localApiUrl(route, id, subPath = "") {
  requireLocalRecruitmentTarget();
  if (!route) {
    throw new Error("Unknown recruitment record type.");
  }
  const url = applicationUrl(`web/index.php/api/v2/${route}`);
  if (id !== undefined) {
    if (!Number.isSafeInteger(id) || id < 1) {
      throw new Error("Expected a positive OrangeHRM record ID.");
    }
    url.pathname += `/${id}`;
  }
  if (subPath) {
    url.pathname += `/${subPath.replace(/^\/+/, "")}`;
  }
  return url.href;
}

function request(kind, { method = "GET", id, subPath = "", qs, body, allowMissing = false } = {}) {
  const url = localApiUrl(routes[kind], id, subPath);
  const send = () => cy.request({
    method, url, qs, body, log: false, followRedirect: false,
    retryOnNetworkFailure: method === "GET", failOnStatusCode: false
  }).then((response) => {
    if (allowMissing && response.status === 404) {
      return null;
    }
    if (response.status < 200 || response.status >= 300 ||
        !Object.hasOwn(response.body ?? {}, "data")) {
      throw new Error(`${kind} ${method} did not return OrangeHRM data (HTTP ${response.status}).`);
    }
    return response.body;
  });
  return method === "GET" ? send() : cy.requireRecordChanges({ checkPage: true }).then(send);
}

export function getRecruitmentRecord(kind, id) {
  return request(kind, { id, allowMissing: true }).then((body) => body?.data ?? null);
}

export function getCandidateAllowedActions(id) {
  return request("candidate", { id, subPath: "actions/allowed" }).then((body) => body.data);
}

export function getCandidateHistory(id) {
  return request("candidate", { id, subPath: "history" }).then((body) => body.data);
}

export function listRecruitmentRecords(kind, filters = {}) {
  const limit = 50;
  const records = [];

  function readPage(offset) {
    const qs = kind === "status" ? undefined : { ...filters, limit, offset };
    return request(kind, { qs }).then(({ data, meta }) => {
      if (!Array.isArray(data) || (!data.length && offset < meta?.total)) {
        throw new Error(`Invalid ${kind} list page at offset ${offset}.`);
      }
      records.push(...data);
      if (offset + data.length < (meta?.total ?? records.length)) {
        return readPage(offset + data.length);
      }
      return records;
    });
  }

  return readPage(0);
}

function recordCreation(kind, data, scope, remember = () => {}) {
  const id = kind === "employee" ? data.empNumber : data.id;
  if (!Number.isSafeInteger(id) || id < 1) {
    throw new Error(`OrangeHRM did not return a valid ID for the created ${kind}.`);
  }
  remember(id);
  return cy.task("recordRecruitmentCreation", { kind, id, scope }, { log: false }).then(() => data);
}

function createRecord(kind, body, scope, remember) {
  return request(kind, { method: "POST", body }).then(({ data }) =>
    recordCreation(kind, data, scope, remember)
  );
}

export function ensurePrerequisite(kind, { filters, identity, values, matches = () => true, uniqueEmail }) {
  // Keep this lookup and any creation on one Cypress chain. Run setup from one operator.
  return listRecruitmentRecords(kind, filters).then((records) => {
    const existing = findExact(records, identity);
    if (uniqueEmail && records.some((record) =>
      record !== existing && record.email?.toLowerCase() === uniqueEmail.toLowerCase()
    )) {
      throw new Error("The prerequisite candidate email belongs to a different record.");
    }
    if (!existing) {
      return createRecord(kind, values, "persistent");
    }
    if (!matches(existing)) {
      throw new Error(`The existing ${kind} prerequisite differs from the planned values.`);
    }
    return existing;
  });
}

export class TemporaryRecruitmentRecords {
  #records = [];

  create(kind, values) {
    const candidate = kind === "candidate";
    const identity = candidate
      ? { firstName: values.firstName, lastName: values.lastName }
      : { name: values.name };
    if ((!candidate && kind !== "vacancy") ||
        !isTemporaryName(candidate ? identity.lastName : identity.name)) {
      throw new Error("Temporary records require a generated QA name.");
    }

    return createRecord(kind, values, "temporary", (id) => {
      this.#records.push({ kind, id, identity });
    });
  }

  recordCandidateCreation({ request: sent, response }, values) {
    const { firstName, lastName, email } = values;
    const created = response?.body?.data;
    const blank = (value) => value ?? "";
    const ownedByEmail = !lastName && /\+[0-9a-f]{16}@example\.com$/.test(email);
    if ((!isTemporaryName(lastName) && !ownedByEmail) || sent.method !== "POST" ||
        sent.url !== localApiUrl(routes.candidate) ||
        blank(sent.body?.firstName) !== firstName || blank(sent.body?.lastName) !== lastName ||
        blank(sent.body?.email) !== email || !response || !created ||
        response.statusCode < 200 || response.statusCode >= 300 ||
        blank(created.firstName) !== firstName || blank(created.lastName) !== lastName ||
        blank(created.email) !== email) {
      throw new Error("Expected a successful local create response for this temporary candidate.");
    }

    return recordCreation("candidate", created, "temporary", (id) => {
      const identity = { firstName: created.firstName, lastName: created.lastName };
      if (ownedByEmail) identity.email = email;
      this.#records.push({ kind: "candidate", id, identity });
    });
  }

  recordVacancyCreation({ request: sent, response }, name, missingNameProof) {
    const created = response?.body?.data;
    const ownsMissingName = name === "" && missingNameProof &&
      Object.hasOwn(sent.body ?? {}, "name") && Object.hasOwn(created ?? {}, "name") &&
      !missingNameProof.existingIds.includes(created?.id) &&
      sent.body?.jobTitleId === missingNameProof.jobTitleId &&
      sent.body?.employeeId === missingNameProof.employeeId &&
      created?.jobTitle?.id === missingNameProof.jobTitleId &&
      created?.hiringManager?.id === missingNameProof.employeeId;
    if ((!isTemporaryName(name) && !ownsMissingName) || sent.method !== "POST" ||
        sent.url !== localApiUrl(routes.vacancy) || (sent.body?.name ?? "") !== name ||
        !response || !created || response.statusCode < 200 || response.statusCode >= 300 ||
        (created.name ?? "") !== name) {
      throw new Error("Expected a successful local create response for this temporary vacancy.");
    }
    const registered = this.#records.find((entry) => entry.kind === "vacancy" && entry.id === created.id);
    if (registered) {
      if (registered.identity.name !== created.name) {
        throw new Error(`Vacancy ID ${created.id} is already registered under a different name.`);
      }
      return cy.wrap(created, { log: false });
    }
    return recordCreation("vacancy", created, "temporary", (id) => {
      this.#records.push({ kind: "vacancy", id, identity: { name: created.name } });
    });
  }

  deleteVacancy(id, remove) {
    const entry = this.#records.find((record) => record.kind === "vacancy" && record.id === id);
    if (!entry) {
      throw new Error("Vacancy deletion requires an ID registered by this test.");
    }
    return this.#checkDeletion(entry).then((record) => {
      if (!record) throw new Error(`Test-owned vacancy ID ${id} is already absent.`);
      return remove(record);
    }).then((data) => this.#confirmDeletion(entry, data));
  }

  #requireOwnedCandidate(id) {
    const entry = this.#records.find((record) => record.kind === "candidate" && record.id === id);
    if (!entry) {
      throw new Error("Workflow setup requires a candidate ID registered by this test.");
    }
    return entry;
  }

  shortlistCandidate(id, note = "") {
    this.#requireOwnedCandidate(id);
    return request("candidate", {
      method: "PUT",
      id,
      subPath: "shortlist",
      body: { note }
    }).then(({ data }) => data);
  }

  scheduleCandidateInterview(id, payload) {
    this.#requireOwnedCandidate(id);
    return request("candidate", {
      method: "POST",
      id,
      subPath: "shedule-interview",
      body: payload
    }).then(({ data }) => data);
  }

  #checkDeletion({ kind, id, identity }) {
    return cy.requireRecordChanges({ checkPage: true })
      .then(() => getRecruitmentRecord(kind, id))
      .then((record) => {
        if (record === null) return null;
        if (record.id !== id || !findExact([record], identity)) {
          throw new Error(`Cleanup stopped because ${kind} ID ${id} no longer matches its recorded identity.`);
        }
        if (kind !== "vacancy") return record;
        return listRecruitmentRecords("candidate", { vacancyId: id }).then((candidates) => {
          if (candidates.length) {
            throw new Error(`Cleanup stopped because vacancy ID ${id} still has candidates.`);
          }
          return record;
        });
      });
  }

  #confirmDeletion({ kind, id }, data) {
    if (!Array.isArray(data) || data.length !== 1 || String(data[0]) !== String(id)) {
      throw new Error(`OrangeHRM did not confirm deletion of ${kind} ID ${id}.`);
    }
    return getRecruitmentRecord(kind, id).then((remaining) => {
      if (remaining !== null) {
        throw new Error(`Deleted ${kind} ID ${id} is still accessible.`);
      }
      return cy.task("recordRecruitmentDeletion", { kind, id }, { log: false });
    });
  }

  cleanup() {
    // Candidates can depend on vacancies. Remove candidates first.
    const records = [...this.#records].sort((a, b) => a.kind.localeCompare(b.kind));

    return cy.wrap(records, { log: false }).each((entry) => {
      const { kind, id } = entry;
      return this.#checkDeletion(entry)
        .then((record) => {
          if (!record) return;
          return request(kind, { method: "DELETE", body: { ids: [id] } })
            .then(({ data }) => this.#confirmDeletion(entry, data));
        })
        .then(() => {
          this.#records = this.#records.filter((record) => record !== entry);
        });
    });
  }
}
