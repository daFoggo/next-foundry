# Review instructions

Read the change request, [testing strategy](docs/02-testing-strategy.md) and affected [project guides](docs/00-start-here.md). Report a concrete failure, its impact and the smallest correction that addresses it.

## Must fix

- A supported user loses required behavior in a supported locale or configuration.
- A protected read or write skips authorization near the data. A write accepts unvalidated input.
- A cache key, tag or response exposes a token, email, secret or internal address.
- A backend failure appears as valid empty data, or a change risks data loss.

## Should fix

- New logic or a bug fix lacks a check that would catch the failure. An existing or extended check counts.
- A route adds an uncovered integration risk. Request a browser test when the failure requires browser behavior. Use a request test for an HTTP contract.
- A test duplicates an existing check without covering a distinct risk. Explain what the remaining check protects before recommending removal.
- A runtime read blocks the page or replaces the entire shell. Scope Suspense to the delayed content. Reserve space when that content has a visible footprint.

## Avoid duplicate reports

Leave formatting, import boundaries, type errors and commit syntax to the automated checks. Skip generated files, lockfile implementation details, generated skills and managed framework instructions. Review the inputs that produce them.

Report up to five minor findings. Summarize any additional minor issues as a count.
