# Test and archive plan

Approved by the owner on 2026-12-14.

1. Inspect Web and Dashboard Vitest and Playwright cases. Keep one browser journey for language switching. Check direct requests separately when they prove routing or response behavior. Follow the testing strategy and internationalization guide.
2. Check dashboard denials before backend effects and provider refresh sharing through the engine. Follow the authentication and data guides. Run the affected suites and verify that controlled faults fail in a disposable copy.
3. Run workspace checks, builds and Playwright. Review the diff against snapshot `d4b40dfe3f20315a2b8502a03085149ab04d6afe`. Record findings using the writing standard.
4. Export a separate ZIP and checksum outside the checkout. Compare the extracted file contents to the intended source. Install with the frozen lockfile and verify the extracted project. Preserve the original working tree.

The distribution name is `next-foundry-2026-12-14.zip`.
