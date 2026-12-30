# Evidence-Driven Delivery (EDD) for Claude Code

**An evidence-driven delivery lifecycle that takes a product from idea to production with Claude Code: gated phases, 19 specialist agents, automated coding gates, and artifacts that hold up to review by a senior architect, an auditor or an enterprise client.**

AI proposes and executes. You approve at every phase gate. Coding gates are enforced automatically: no unit of work reaches review with a red gate.

```mermaid
flowchart LR
  subgraph I[Inception - what & why]
    A0[1.0 Codebase audit] --> A1[1.1 Requirements] -->|PG1| A2[1.2 Architecture + scalability/resilience review] -->|PG2| A3[1.3 Security & compliance] -->|PG3| A4[1.4 AI design] --> A5[1.5 Units & plan]
  end
  subgraph C[Construction - per unit]
    B1[2.1 Tests first] --> B2[2.2 Implement] --> B3{2.3 Coding gates CG1-16}
    B3 -->|fail| H[Self-heal ≤3] -->|still failing| R[RCA] -->|needs decision| U((You))
    H --> B3
    B3 -->|pass| B4[2.4 NFR verify] --> B5[2.5 Review] -->|PG5| B6[Unit done]
  end
  subgraph O[Operations]
    D1[3.1 CI/CD, IaC, observability] --> D2[3.2 Release readiness] -->|PG6| Prod((Production))
  end
  A5 -->|PG4| B1
  B6 --> D1
  SP[Spike] -.-> A2
```

## Why
Most "AI writes code" workflows skip what makes software production-grade: quantified requirements, written
architecture decisions, threat models, test-first delivery, measurable quality gates and an operations plan.
EDD encodes those practices into Claude Code so every project produces the evidence by default.

## Spec-driven
Every feature starts as a file in `specs/` with numbered, testable criteria:

1. **Draft**: the AI writes it and lists its open questions.
2. **Publish**: you approve it. The file records who, when, your words and a hash of the text, so a later edit shows.
3. **Build**: tests that carry the criterion IDs come first. The spec becomes `Built` when every criterion has a test and
   the gate record exists.

## Install

**As a Claude Code plugin (recommended)**
```bash
claude plugin marketplace add tijo-thomaz/evidence-driven-delivery
claude plugin install edd@evidence-driven-delivery
```
Or from inside a session: `/plugin marketplace add tijo-thomaz/evidence-driven-delivery`, then `/plugin install edd@evidence-driven-delivery`.
Update later with `claude plugin update edd@evidence-driven-delivery`. With a plugin install the skill is namespaced, so the
commands below start with `/edd:edd` instead of `/edd`.

**Manual install**
```bash
git clone https://github.com/tijo-thomaz/evidence-driven-delivery
cd evidence-driven-delivery
./install.sh                     # macOS / Linux / WSL  (add --project to install into ./.claude)
powershell -File install.ps1     # Windows              (add -Project to install into .\.claude)
```
Restart Claude Code after installing.

## Quick start
```
/edd                       start a project: it asks for intent, users, work type, deploy target, PII?, AI?
/edd status                where are we? phase, last gate, next step, blockers
/edd audit                 full audit of an existing codebase: decisions, drawbacks, edge cases, roadmap
/edd spec                  spec-driven work: draft, publish (only you), build, status
/edd cqbp                  local SonarQube check with a target of zero
/edd seo <url>             name-search audit of a public site, with a list of what only you can do
/edd gates U-02            run coding gates for a unit (with the self-heal -> RCA loop)
/edd spike <question>      time-boxed investigation that ends in an ADR recommendation
/edd rca <bug/incident>    blameless root-cause analysis with a regression test and CAPA
```
To run the orchestrator as your main session: `claude --agent edd-orchestrator`.

Everything is written to `edd-docs/` in your project: state, an append-only audit log, a compressed memory file,
and every artifact. You can stop and resume at any point.

## The agents
| Phase | Agent | Produces |
|-------|-------|----------|
| Control | `edd-orchestrator` | Routing, gate enforcement, failure loops |
| | `edd-context-keeper` | `context.min.md`: the whole project state in under 800 words, so agents spend fewer tokens |
| Inception | `edd-codebase-auditor` | Reconstructed ADRs, graded findings, edge cases, modernisation roadmap |
| | `edd-product-analyst` | PRD, INVEST stories, Given/When/Then criteria, quantified NFRs |
| | `edd-architect` | C4 diagrams, ADRs, NFR → tactic mapping, cost estimate |
| | `edd-scalability` | Load model, capacity plan, bottlenecks, k6 load tests |
| | `edd-robustness` | FMEA, timeout budgets, fault-injection and property-based tests |
| | `edd-security-architect` | STRIDE threat model, ASVS requirements, GDPR / EU AI Act / NIS2 assessment |
| | `edd-ai-engineer` | Model choice, RAG/agent design, eval suite, guardrails, cost budget |
| | `edd-spike` | Time-boxed experiment with evidence and a draft ADR |
| | `edd-planner` | Vertical-slice units of work, dependency graph, traceability matrix |
| Construction | `edd-test-engineer` | Test plan and failing tests first |
| | `edd-developer` | Implementation that follows the ADRs and patterns |
| | `edd-code-quality` | `gates.yml`, gate runner, CG1–CG16 results with evidence |
| | `edd-self-heal` | Bounded fixes for failed gates; it may not weaken tests or thresholds |
| | `edd-rca` | 5 Whys, contributing factors, regression test, preventive actions |
| | `edd-reviewer` | Correctness, security and design review (runs only once the gates are green) |
| Operations | `edd-devops` | CI/CD running the same gates, IaC, SLOs, auto-rollback |
| | `edd-release-manager` | Evidence-based release checklist, runbook, changelog, handover |

## Quality gates
Coding gates run for every unit. These are the defaults; a project overrides them in `edd-docs/gates.yml`, and
each override needs an ADR:

| Gate | Default threshold |
|------|-------------------|
| CG1–CG3 Build, lint, types | Clean; strict type-check |
| CG4 Tests | 100% pass, 3 runs to catch flakiness |
| CG5 Coverage | Diff coverage ≥ 80%, branch ≥ 70% |
| CG6 Mutation | ≥ 60% on the domain core (product work only) |
| CG7 Complexity | Cyclomatic ≤ 10, functions ≤ 50 lines |
| CG8 Duplication | ≤ 3% |
| CG9 Architecture | No cycles; layer rules enforced |
| CG10 Security | No critical/high SAST or CVE findings; no secrets; licence policy |
| CG11 Robustness | Timeouts, idempotent retries, tested error paths |
| CG12 Performance | p95 within the NFR budget (hot paths) |
| CG13 AI evals | Pass rate ≥ threshold; no regression > 2 points |
| CG14 Docs | APIs, ADRs and changelog updated |
| CG15 Spec | Every criterion has a test; published text unchanged |
| CG16 CQBP | Local SonarQube: 0 bugs, vulnerabilities, code smells and open hotspots |

There is tooling guidance for Python, TypeScript, Java, .NET and Go. A gate passes only on evidence; a tool that
can't run marks the gate **BLOCKED**, never PASS.

## What's inside
```
.claude-plugin/          plugin + marketplace manifests
skills/edd/SKILL.md    the lifecycle (orchestrator instructions)
skills/edd/references/
  quality-gates.md       phase gates, coding gates, tooling per stack, failure loop, gates.yml template
  patterns.md            ~90 patterns by usage, with use-when / avoid-when, plus anti-patterns
  standards.md           ISO 25010/29148, C4, ADR, OWASP ASVS/Top 10/LLM Top 10, NIST SSDF, GDPR, EU AI Act, WCAG
  templates.md           PRD, story, ADR, threat model, unit, review templates
  state-template.md      project state tracker
skills/spec/             draft -> publish -> build rule, and the CG15 checker
skills/cqbp/             local SonarQube check (CG16)
skills/seo/              name-search audit for public sites
tests/                   tests for the three scripts: node --test "tests/*.test.mjs"
agents/                  19 edd-* subagents
```

## Adaptive depth
| Work type | Runs |
|-----------|------|
| `spike` | lightweight requirements → spike → implement → CG1/CG2/CG4 |
| `feature` | audit, requirements, security, plan, the full construction loop, CI deltas |
| `product` | every stage and every gate |

## Limitations
- Compliance output (GDPR, EU AI Act, NIS2) is an engineering assessment, **not legal advice**.
- Gates depend on the tools available in your environment. Missing tools are reported as BLOCKED.
- Subagents cannot spawn subagents. The lifecycle runs from the `/edd` skill or from `claude --agent edd-orchestrator`.
- Running every stage of a full product costs a lot of tokens. Use the `spike` or `feature` depth for smaller work.

## Contributing
Issues and PRs are welcome: new gates, stack tooling, patterns, or agents. Keep agents focused on one stage,
evidence-driven and token-lean. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License
[MIT](LICENSE) © 2026 Tijo Thomas
