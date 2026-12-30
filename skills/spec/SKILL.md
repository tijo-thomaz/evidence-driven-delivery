---
name: spec
description: Spec-driven development for EDD. Takes a feature spec through draft, publish and build, with numbered acceptance criteria, an owner approval stamped into the file, and a coverage check that links every criterion to a test. Use when the user says "write a spec", "draft spec", "publish the spec", "build the spec", "spec status", or before any feature work in a repo that has a specs/ folder.
---

# Spec-driven development

`specs/` is the source of truth. Code and tests follow it. Rationale, audits and history stay in `edd-docs/`.

`<spec>` below is this skill's folder. The script needs Node 20 or later and has no dependencies.
Copy it into the project (for example `scripts/spec.mjs`) so that CI can run it too.

## The rule
| Step | Status in the file | Who moves it | What must be true |
|------|--------------------|--------------|-------------------|
| 1. Draft | `Draft` | AI | Criteria are numbered and testable. Open questions are listed |
| 2. Publish | `Published` | **The owner only** | The owner read the draft and said yes. 0 open questions |
| 3. Build | `Built` | AI, on evidence | Every criterion is cited by a test, and the unit's gate record exists |

1. **No feature code before `Published`.** Spikes are the only exception, and their code is thrown away.
2. **A published spec is frozen.** The publish step stamps a hash of the text. Any later edit fails the check until
   the spec goes back to `Draft` and the owner publishes it again.
3. **The AI never publishes on its own.** Run `publish` only after the owner approves this draft in their own words,
   and pass those words with `--quote`. An instruction to build, given before the draft existed, is not approval of it.
4. **`Built` needs evidence**, not a claim: pass the gate record with `--evidence`.

## File format: one file per feature, `specs/<feature>.md`
```
# <Feature>
Status: Draft
Prefix: <PREFIX>
Traces: <FR/US IDs, finding IDs or the request>

## Acceptance criteria
- **<PREFIX>-AC-01** — Given <state>, when <action>, then <one observable outcome>. _Traces: <ID> · Verify: unit | e2e | gate_

## Open questions
- none
```
- One outcome per criterion. Use numbers, not adjectives ("at most 2.5 s", not "fast").
- Cover the happy path, empty and extreme input, errors, keyboard use and reduced motion for UI, and no-JavaScript if the page is public.
- IDs are never reused or renumbered. To retire one, strike it through and give the reason:
  `- ~~**ABC-AC-03** — …~~ (retired: <reason>)`.
- When a new spec changes an older one, amend or retire the older criteria in the same draft. Never leave two criteria that contradict each other.
- Tests carry the ID in their name: `it('ABC-AC-01 …')`, `t.Run("ABC-AC-01 …")`, `def test_ABC_AC_01_…`. A comment does not count.
- Criteria with no test yet go in `specs/pending.txt`, one ID per line.

## Commands
```
node <spec>/scripts/spec.mjs status
node <spec>/scripts/spec.mjs publish specs/<feature>.md --by "<owner>" --quote "<their words>"
node <spec>/scripts/spec.mjs draft   specs/<feature>.md                       # reopen a published spec
node <spec>/scripts/spec.mjs built   specs/<feature>.md --evidence <gate record>
node <spec>/scripts/spec.mjs check [--lifecycle-only]                         # gate CG15
```

## With the EDD lifecycle
- Draft is stage 1.1, publish is part of PG1 for the feature, and the units from stage 1.5 list the criterion IDs they cover.
- Stage 2.1 writes failing tests that carry the IDs. The unit cannot reach PG5 while one of its criteria is in `pending.txt`.
- `built` runs after PG5. Record publish and built in `edd-docs/audit.md`.
