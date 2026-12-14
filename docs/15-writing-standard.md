---
title: Writing standard
description: How to write docs, READMEs, reports and commit text.
---

# Documentation writing standard

Apply this standard to guides, README files, reports, slides, commit messages and pull request descriptions.

## How to work

1. Draft with the `technical-writing` skill. Review with the `unslop` skill.
2. Check system claims against the code or a running service. Label a proposed change as a proposal.
3. Replace stale guidance when you update it. Keep one current version.

## Organize a guide

Start with the reader's task and the expected outcome. Name prerequisites and link to the guide that owns them. State where commands run and how readers can verify the result.

Keep instructions for current behavior separate from proposed examples. Use repository-relative paths. Link to working source when copying it would create a second version to maintain.

Give each guide in `docs/` a two-digit prefix and a descriptive filename. Keep `docs/00-start-here.md` as the starting point. Add the guide to the relevant task row. Preserve conventional filenames such as `README.md` and `AGENTS.md`.

When a guide moves, update links, section references, lint messages and tool configuration. Keep the debt register and dated work records under `docs/work/`. Leave existing work records unchanged when reorganizing the numbered guides.

## Length and presentation

Give readers enough detail to complete the task. Keep details that directly support it.

| Information                                                | Format                                                                                                 |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Architecture, flow, sequence, data relationships, or state | Use a figure when it explains more than prose. Follow the Diagram Design skill for artwork and layout. |
| Comparison, inventory, measurements, or evidence           | A Markdown table                                                                                       |
| Commands, code, or file trees                              | A fenced code block                                                                                    |
| A short warning or note                                    | A block quote                                                                                          |

Give each figure or table one subject. Introduce it and explain what the reader should take from it.

Write reports in the team's voice. State decisions and the evidence behind them. Describe material limits and what would address them. Keep drafting notes in working files.

## Wording

- Use one idea per sentence. Split sentences longer than about 25 words.
- Use active voice and name the actor. Write complete sentences with a subject and a verb.
- Use the same term for the same thing. Spell out an abbreviation on first use.
- Use plain words and precise verbs. Use punctuation that keeps each thought easy to read.
- Use sentence case for headings. Use bold for interface labels or emphasis that helps the reader.
- Qualify a statement when the evidence calls for it. Keep greetings, praise, and closing pleasantries out of technical copy.

## Phrases to revise

| Pattern                                             | Revision                                                           |
| --------------------------------------------------- | ------------------------------------------------------------------ |
| Claims of broad importance or popularity            | State what the system does. Name a source if the claim matters.    |
| Vague relationships between components              | Name the caller, the callee, and what they exchange.               |
| A trailing claim about improved experience          | End with the observed behavior or measurement.                     |
| Anonymous opinions                                  | Attribute the opinion or remove it.                                |
| A generic conclusion about challenges and prospects | Name the limit and the next action.                                |
| Recognition with no evidence                        | Include it only if you can cite evidence and it serves the reader. |

## Before publishing

- Check that each claim names the relevant part of the project.
- Trace each measurement to a command, a file, or a recorded observation.
- Open each relative link and verify its section anchor.
- Follow the task from the index. Confirm that the reader can find the prerequisites, action and expected result.
