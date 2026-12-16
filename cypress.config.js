const { defineConfig } = require("cypress");
const { randomUUID } = require("node:crypto");
const { appendFileSync, mkdirSync } = require("node:fs");
const { join } = require("node:path");
const { readDataset, readExcel } = require("./utils/excelReader");
const { resolveEnvironment, requireRecordChanges } = require("./utils/environment");

const reportDir = `reports/runs/${new Date().toISOString().replace(/[:.]/g, "-")}-${randomUUID().slice(0, 8)}`;

module.exports = defineConfig({

  reporter: "cypress-mochawesome-reporter",

  reporterOptions: {
    reportDir,
    charts: true,
    reportPageTitle: "OrangeHRM Recruitment Test Report",
    embeddedScreenshots: true,
    inlineAssets: true,
    saveJson: true
  },

  screenshotOnRunFailure: true,
  video: false,

  e2e: {

    testIsolation: true,

    defaultCommandTimeout: 15000,
    pageLoadTimeout: 120000,

    setupNodeEvents(on, config) {
      const target = resolveEnvironment(config.baseUrl, config.env);
      config.baseUrl = target.baseUrl;
      config.expose = {
        ...config.expose,
        targetEnvironment: target.type,
        allowRecordChanges: target.allowRecordChanges
      };
      require("cypress-mochawesome-reporter/plugin")(on);

      function auditRecruitmentRecord(filename, { kind, id, scope }) {
        requireRecordChanges(target, config.baseUrl);
        const kinds = scope === "persistent" ? ["jobTitle", "employee", "vacancy", "candidate"] :
          scope === "temporary" ? ["vacancy", "candidate"] : [];
        if (target.type !== "local" || target.baseUrl !== "http://localhost/orangehrm" ||
            !kinds.includes(kind) || !Number.isSafeInteger(id) || id < 1) {
          throw new Error("Invalid local recruitment audit record.");
        }
        const directory = join(config.projectRoot, reportDir);
        mkdirSync(directory, { recursive: true });
        appendFileSync(join(directory, filename), JSON.stringify({ kind, id, scope }) + "\n", { mode: 0o600 });
        return null;
      }

      on("task", {
        readExcel,
        readDataset(name) {
          return readDataset(name, config.env);
        },
        requireRecordChanges({ activeBaseUrl, pageUrl }) {
          return requireRecordChanges(target, activeBaseUrl, pageUrl);
        },
        recruitmentRunId() {
          return randomUUID().replaceAll("-", "").slice(-16);
        },
        recordRecruitmentCreation(record) {
          return auditRecruitmentRecord("recruitment-records.jsonl", record);
        },
        recordRecruitmentDeletion({ kind, id }) {
          return auditRecruitmentRecord("recruitment-deletions.jsonl", { kind, id, scope: "temporary" });
        }
      });

      return config;
    }
  }
});
