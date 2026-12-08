const adminCredentialKeys = ["ADMIN_USERNAME", "ADMIN_PASSWORD"];
const supportedKeys = new Set([
  ...adminCredentialKeys,
  "TEST_VACANCY",
  "KNOWN_FIRST_NAME",
  "KNOWN_LAST_NAME",
  "KNOWN_STATUS",
  "RUN_ID",
  "KNOWN_EMAIL",
  "UNSUPPORTED_FILE",
  "BOUNDARY_NAME",
  "JOB_TITLE",
  "HIRING_MANAGER"
]);

function requireConfiguredText(settings, key) {
  const value = Object.hasOwn(settings, key) ? settings[key] : undefined;
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error(`Set ${key} to a non-blank string in the Cypress environment configuration.`);
  }
  return value;
}

function resolvePlaceholders(rows, settings) {
  return rows.map((row) => Object.fromEntries(
    Object.entries(row).map(([column, value]) => {
      if (typeof value !== "string") {
        return [column, value];
      }

      const resolved = value.replace(/\$\{([^{}]*)\}|\$\{/g, (_, key) => {
        if (!key || !/^[A-Z][A-Z0-9_]*$/.test(key)) {
          throw new Error("Invalid Excel placeholder syntax. Use a supported ${KEY}.");
        }
        if (!supportedKeys.has(key)) {
          throw new Error(`Unsupported Excel placeholder: ${key}.`);
        }
        return requireConfiguredText(settings, key);
      });
      return [column, resolved];
    })
  ));
}

module.exports = { adminCredentialKeys, requireConfiguredText, resolvePlaceholders };
