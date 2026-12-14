---
title: Testing strategy
description: Choose which failures to cover, where to test them and when to retire a test.
---

# Testing strategy

Before adding a test, finish this sentence.

> If ___ breaks, ___ will experience ___. This check will catch it by observing ___.

For example, a worker can restart after saving a record but before acknowledging the job. Replaying that job must leave exactly one record. A test that checks only the worker's return value would miss the duplicate.

Use this guide for a library, service, interface, data pipeline or installed application. Apply the project's release rules and required evidence first. The examples use no particular framework.

## 1. Choose the risks

Start with the changed outcome. Identify the caller, inputs, stored state, external effects and recovery path. Ask who loses data, time or access if the outcome is wrong.

| Signal                                                                   | What to do                                                                                                  |
| ------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------- |
| A failure can expose data, corrupt state or cause an irreversible action | Check the permitted and denied paths. Verify the resulting state, including effects that must never happen. |
| A dependency, format or platform changes                                 | Test the boundary where the two sides meet. Include a known incompatible input or version when relevant.    |
| A common workflow changes                                                | Exercise a representative journey through the public interface. Check the result users rely on.             |
| A rare failure is hard to detect or recover from                         | Simulate it at the responsible boundary. Check recovery, error reporting and partial results.               |
| Only wording, formatting or an internal name changes                     | Use existing checks and inspect the rendered result. Add a test if the exact output is a contract.          |

Consider likelihood, impact and recoverability together. A low-frequency failure can still warrant direct coverage. Preserve mandatory evidence for safety, accessibility, security and regulatory obligations.

## 2. Find the cheapest check that can see the failure

Search existing tests by the expected outcome, error code or side effect. A check earns its place if it can detect a distinct failure or provide required independent evidence.

| Failure                                 | First place to test                                           | Reason to go further                                                            |
| --------------------------------------- | ------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| A calculation rounds incorrectly        | Pure function with known inputs and outputs                   | A storage format or external system changes precision.                          |
| A parser accepts a malformed record     | Parser or public library entry point                          | A file reader changes encoding or line endings.                                 |
| A client and server disagree on a field | Contract check against the agreed schema or verified examples | Routing, serialization or a deployed version can change the payload.            |
| Two writers overwrite one another       | Integration test against the actual storage engine            | The production topology changes locking or delivery guarantees.                 |
| A user cannot finish a task             | Component or command test for local behavior                  | Navigation, permissions, multiple processes or rendering determine the outcome. |
| A package omits a required file         | Install or launch the built artifact in a clean environment   | A supported operating system or device loads it differently.                    |

A mock can reproduce a timeout. It cannot prove the real provider accepts a request. Keep one check at each boundary that introduces a different failure mode. Avoid repeating the entire input matrix at every layer. See [The Practical Test Pyramid](https://martinfowler.com/articles/practical-test-pyramid.html#AvoidTestDuplication).

### Decide whether to write a new test

1. **Reuse** a check that already fails for the defect. Run it against the changed behavior.
2. **Extend** a focused check when a new input follows the same setup and assertion.
3. **Add** a separate case when the failure, setup, recovery or diagnostic is different.
4. **Skip a new automated case** when the behavior is unchanged and existing checks demonstrate it. Record the evidence when the decision affects release confidence.

For a bug, reproduce the actual failing input or sequence first. Observe the expected failure, apply the fix and rerun the check. Remove private data from fixtures. For new logic, start from the observable rule before implementing it.

## 3. Reduce the input space

Use the simplest technique that captures the rule. [The International Software Testing Qualifications Board syllabus, section 4.2](https://istqb.org/wp-content/uploads/2024/11/ISTQB_CTFL_Syllabus_v4.0.1.pdf#page=39) describes these black-box techniques.

| Shape of the rule                      | Technique                | Example                                                                                     |
| -------------------------------------- | ------------------------ | ------------------------------------------------------------------------------------------- |
| Many inputs receive the same treatment | Equivalence partitioning | Choose one supported format and one unsupported format if each group follows a single rule. |
| Behavior changes at a threshold        | Boundary value analysis  | For an inclusive upper limit of 100, try 99, 100 and 101.                                   |
| Several conditions decide the result   | Decision table           | Map membership and account status to access decisions. Keep a row for each distinct rule.   |
| Order or history affects the result    | State transitions        | Try a first delivery, a retry after success and a retry after interruption.                 |

Group inputs only when the contract gives them the same behavior. An omitted value and an empty value may have different meanings. Add explicit cases for known defects and interactions.

### Select configurations for a file converter

Suppose a file converter supports two operating systems, two encodings and two output formats. Testing every combination requires eight runs. The following four runs cover every pair of values across different columns.

| Run | System  | Encoding | Output |
| --- | ------- | -------- | ------ |
| 1   | Linux   | UTF-8    | CSV    |
| 2   | Linux   | UTF-16   | JSON   |
| 3   | Windows | UTF-8    | JSON   |
| 4   | Windows | UTF-16   | CSV    |

This set misses Windows with UTF-16 and JSON. If that combination once corrupted output, keep it as a fifth case. Use exhaustive coverage when the space is small and the consequences justify it. Exclude impossible combinations before selecting cases. [NIST explains interaction coverage and its limits](https://csrc.nist.gov/projects/automated-combinatorial-testing-for-software/faqs).

## 4. Keep each test useful

- Assert an observable result, such as an exit code, a persisted record, a returned error or an accessible control. Include negative effects when relevant.
- Give each case a name that explains what failed. A single journey can check several related outcomes. Separate independent failures that would hide one another.
- Control time, randomness, network responses and shared state when they affect repeatability. Run each case independently. Keep a reproducible seed for generated failures.
- Parameterize cases that share one rule. A data table reduces repeated code. Each row still costs a test execution, as in [Vitest's test.each](https://vitest.dev/api/test.html#test-each).
- Test the integration choices your team owns. Avoid retesting a dependency's internals. [Playwright's testing guidance](https://playwright.dev/docs/best-practices) illustrates this for browsers.

For an unfamiliar or visual change, use an exploratory session to discover missed states. Record the build, steps and outcome. Automate a discovered regression at the narrowest reliable boundary.

## 5. Audit an existing suite

Review the affected tests when a feature changes. Start with expensive, flaky or frequently edited cases. For each candidate, ask which defect would escape if you removed it.

| Finding                                                      | Action                                                                     | Evidence to keep                                                                                     |
| ------------------------------------------------------------ | -------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Two tests detect the same defect under equivalent conditions | Keep the clearer, faster check.                                            | Show that it fails for the same faulty behavior.                                                     |
| A slow journey repeats every validation rule                 | Move the rule matrix closer to the validator. Keep one journey for wiring. | Verify that the journey still detects a broken connection.                                           |
| The product no longer supports a behavior                    | Retire obsolete expectations and unused fixtures together.                 | Confirm whether old clients or stored data still need compatibility.                                 |
| A case fails intermittently                                  | Investigate timing, isolation and the product itself.                      | If quarantine is necessary, assign an owner, a deadline and replacement coverage for critical risks. |
| A test passes even when the rule is broken                   | Strengthen its assertion or replace the case.                              | Demonstrate a failure for a controlled defect.                                                       |

Identical code coverage alone cannot prove two tests are interchangeable. They may check different outcomes. For a critical rule, temporarily change one condition in an isolated checkout and confirm that the intended test fails. Restore the condition and rerun. A mutation tool can automate the exercise. Inspect [surviving and equivalent mutations](https://stryker-mutator.io/docs/mutation-testing-elements/mutant-states-and-metrics/) before adding cases.

## 6. Decide what to run

During development, run the smallest relevant set for fast feedback. Expand it when shared code, configuration, schemas or build tooling change. Run the required release checks before shipping. Selecting fewer tests for a local run leaves the suite intact.

Track which defects escaped, which tests catch them, how long feedback takes and how often unchanged code fails. Use coverage to locate unexamined behavior. A target test count or a coverage percentage cannot establish that an important failure would be caught.

## 7. Review a change

Use these questions in a review or handoff. A short answer is enough.

- Which behavior changed and what failure matters most?
- Which existing or new check detects it? What would fail before the fix?
- Which cases were combined or removed? What still protects their outcomes?
- What did the team run, what remains unverified and who owns the remaining risk?
