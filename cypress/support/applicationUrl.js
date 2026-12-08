export function applicationUrl(relativePath) {
  return new URL(relativePath, `${Cypress.config("baseUrl").replace(/\/+$/, "")}/`);
}
