# Rayat Al Ezz API tests

Use Node.js 24 and a separate test MongoDB instance (tested with 7.0.24).
From the server directory in PowerShell with local MongoDB running:

```powershell
npm ci
$env:TEST_CONNECTION_STRING = "mongodb://127.0.0.1:27017"
npm run coverage
Start-Process .\results\index.html
```

The suite starts its own HTTP server and creates a random rayat_test_ database.
It deletes that database after the run. Keep credentials out of Git.
Use npm test for a run without coverage. It replaces cases.json without hit data.
Run npm run coverage again to refresh the full evidence.

- test/api.test.js sets up the database and runs the initial 67 HTTP checks.
- scripts/requirements.js runs 20 groups with 97 cases plus setup and extra checks.
- scripts/coverage.cjs measures server/src with Istanbul using Node module hooks.
- results/cases.json maps case IDs to inputs, outcomes and executed code.
  S means statement, B means branch outcome and L means source line.
- results/original.json lists the initial checks in order.
- results/index.html opens the complete coverage report offline.

The report uses the Amman calendar date at runtime. R20 dates will change on later runs.
