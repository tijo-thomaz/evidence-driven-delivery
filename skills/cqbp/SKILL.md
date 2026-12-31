---
name: cqbp
description: Code quality best practice check (CQBP) for EDD. Runs a SonarQube scan on this computer and fails on any open bug, vulnerability, code smell or unreviewed security hotspot, then drives the count to zero with real fixes. Use when the user says "CQBP", "code quality check", "run SonarQube", "zero code smells", "zero vulnerabilities", or before a unit goes to review.
---

# Code quality best practice (CQBP)

Target: **0 bugs, 0 vulnerabilities, 0 code smells, 0 hotspots left to review.** This is gate CG16.
It runs on this computer. No code leaves it, and SonarCloud is not used.

`<cqbp>` below is this skill's folder.

## Set up once
1. Start a server that listens on this computer only.
   - Docker: `docker run -d --name sonarqube -p 127.0.0.1:9000:9000 sonarqube:community`
   - No Docker: unpack the SonarQube Community Build zip and a full JDK 21 (a JRE is not enough: the search engine
     needs `jdk.jlink`). Check both checksums. Set `sonar.web.host=127.0.0.1` in `conf/sonar.properties`.
2. Change the default admin password and create a token. Keep both outside the repository.
3. In the project, write `sonar-project.properties` with `sonar.projectKey`, `sonar.sources`, `sonar.tests` and the
   coverage report path. Exclude only generated files, vendored files and build output.

## Run
```
SONAR_TOKEN=... node <cqbp>/scripts/cqbp.mjs --key <projectKey> --out edd-docs/construction/U-NN/gates/cqbp.json
```
Run the tests with coverage first, so that the scan can read the report. Exit code: 0 clean, 1 findings, 78 BLOCKED
(no server or no token). BLOCKED is never a pass.

## Drive it to zero
1. First run on an existing codebase: save the result as the baseline and fix in this order: vulnerabilities, bugs,
   hotspots, then smells by rule, most frequent first. One rule per commit keeps the review easy.
2. **Fix the cause.** Delete dead code, split long functions, name things, handle the error.
3. After each batch run the full tests. A quality fix must not change behaviour.
4. **Never** reach zero by turning rules off, adding `NOSONAR`, widening `sonar.exclusions`, or bulk-accepting issues.
5. A finding that is truly wrong may be marked false positive in SonarQube, one at a time, with a comment that says
   why. The script lists every one in its output, and fails if a comment is missing.

SonarQube does not replace the dependency scan, the secret scan or the tests. CG4 and CG10 still run.
