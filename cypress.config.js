const { defineConfig } = require("cypress");
const { randomUUID } = require("node:crypto");
const { readDataset, readExcel } = require("./utils/excelReader");
const { resolveEnvironment, requireRecordChanges } = require("./utils/environment");

module.exports = defineConfig({

  reporter: "cypress-mochawesome-reporter",

  reporterOptions: {
    reportDir: `reports/runs/${new Date().toISOString().replace(/[:.]/g, "-")}-${randomUUID().slice(0, 8)}`,
    charts: true,
    reportPageTitle: "OrangeHRM Recruitment Test Report",
    embeddedScreenshots: true,
    inlineAssets: true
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

      on("task", {
        readExcel,
        readDataset(name) {
          return readDataset(name, config.env);
        },
        requireRecordChanges({ activeBaseUrl, pageUrl }) {
          return requireRecordChanges(target, activeBaseUrl, pageUrl);
        }
      });

      return config;
    }
  }
});
