const XLSX = require("xlsx");
const path = require("node:path");
const { resolvePlaceholders } = require("./placeholders");

const datasets = ["authentication", "candidates", "vacancies"];

function readExcel(filePath) {
  const workbook = XLSX.readFile(filePath);

  const sheetName = workbook.SheetNames[0];

  const worksheet = workbook.Sheets[sheetName];

  return XLSX.utils.sheet_to_json(worksheet, {
    defval: ""
  });
}

function readDataset(name, settings) {
  if (!datasets.includes(name)) {
    throw new Error("Choose an Excel dataset: authentication, candidates, or vacancies.");
  }

  const filePath = path.join(__dirname, "../cypress/fixtures", `${name}.xlsx`);
  return resolvePlaceholders(readExcel(filePath), settings);
}

module.exports = { readExcel, readDataset };
