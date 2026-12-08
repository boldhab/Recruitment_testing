const demoHost = "opensource-demo.orangehrmlive.com";
const demoBaseUrl = `https://${demoHost}`;
const localHosts = ["localhost", "127.0.0.1", "[::1]"];

function readHttpUrl(value, setting) {
  const url = typeof value === "string" && URL.canParse(value) ? new URL(value) : null;

  if (!url || !["http:", "https:"].includes(url.protocol) ||
      url.username || url.password || url.search || url.hash) {
    throw new Error(`${setting} must be an HTTP(S) URL without credentials, a query, or a fragment.`);
  }

  return url;
}

function normalizeBaseUrl(url) {
  return url.origin + url.pathname.replace(/\/+$/, "");
}

function isPublicDemo(url) {
  const hostname = url.hostname.replace(/\.+$/, "");
  return hostname === demoHost || hostname.endsWith(`.${demoHost}`);
}

function resolveEnvironment(baseUrl, env = {}) {
  const type = env.TARGET_ENV || "demo";
  if (!["demo", "local", "authorized-remote"].includes(type)) {
    throw new Error("TARGET_ENV must be demo, local, or authorized-remote.");
  }

  const configuredUrl = baseUrl ?? (env.BASE_URL || (type === "demo" ? demoBaseUrl : ""));
  const url = readHttpUrl(configuredUrl, "BASE_URL");
  const isLocal = localHosts.includes(url.hostname.replace(/\.+$/, ""));
  const isDemo = isPublicDemo(url);

  if (isDemo && type !== "demo") {
    throw new Error("The public OrangeHRM demo must use TARGET_ENV=demo.");
  }
  if ((type === "demo" && !isDemo) || (type === "local" && !isLocal) ||
      (type === "authorized-remote" && isLocal)) {
    throw new Error("BASE_URL does not match TARGET_ENV.");
  }

  const flag = env.ALLOW_RECORD_CHANGES;
  if (![undefined, "", false, "false", true, "true"].includes(flag)) {
    throw new Error("ALLOW_RECORD_CHANGES must be true or false.");
  }

  const target = normalizeBaseUrl(url);
  const allowRecordChanges = flag === true || flag === "true";
  if (allowRecordChanges) {
    if (isDemo) {
      throw new Error("Record changes are blocked on the public OrangeHRM demo.");
    }
    const approvedUrl = readHttpUrl(env.APPROVED_MUTATION_URL, "APPROVED_MUTATION_URL");
    if (normalizeBaseUrl(approvedUrl) !== target) {
      throw new Error("APPROVED_MUTATION_URL must match BASE_URL for record changes.");
    }
  }

  return { type, baseUrl: target, allowRecordChanges };
}

function requireRecordChanges(target, activeBaseUrl, pageUrl) {
  if (!target.allowRecordChanges) {
    throw new Error("Record changes are disabled for this test run.");
  }

  const active = readHttpUrl(activeBaseUrl, "Active Cypress base URL");
  if (isPublicDemo(active) || normalizeBaseUrl(active) !== target.baseUrl) {
    throw new Error("The active Cypress base URL must match the approved target for record changes.");
  }

  if (pageUrl !== undefined) {
    const page = readHttpUrl(pageUrl, "Current application page URL");
    const pagePath = page.pathname.replace(/\/+$/, "");
    const basePath = active.pathname.replace(/\/+$/, "");
    if (page.origin !== active.origin ||
        (pagePath !== basePath && !pagePath.startsWith(`${basePath}/`))) {
      throw new Error("The current page is outside the approved target for record changes.");
    }
  }

  return true;
}

module.exports = { resolveEnvironment, requireRecordChanges };
