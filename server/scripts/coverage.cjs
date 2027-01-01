const { registerHooks } = require("node:module");
const { fileURLToPath } = require("node:url");
const path = require("node:path");
const fs = require("node:fs");
const instrument = require("istanbul-lib-instrument").createInstrumenter({
  esModules: true,
});
const coverage = require("istanbul-lib-coverage");
const reports = require("istanbul-reports");
const report = require("istanbul-lib-report");
registerHooks({
  load(url, context, next) {
    const source = next(url, context);
    if (!url.startsWith("file:")) return source;
    const name = fileURLToPath(url);
    if (
      !name.startsWith(path.resolve("src") + path.sep) ||
      !name.endsWith(".js")
    )
      return source;
    return {
      ...source,
      source: instrument.instrumentSync(fs.readFileSync(name, "utf8"), name),
    };
  },
});
process.on("exit", () => {
  const map = coverage.createCoverageMap(global.__coverage__ || {});
  if (!map.files().length) return;
  const context = report.createContext({ dir: "results", coverageMap: map });
  for (const type of ["text", "json-summary", "html"])
    reports.create(type).execute(context);
});
