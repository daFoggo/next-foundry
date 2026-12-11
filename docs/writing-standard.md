---
title: Writing standard
description: How to write docs, READMEs, reports and commit text.
group: standards
---

# Documentation writing standard

Use this standard for next-foundry docs, README files, reports, slides, commits, and pull request descriptions.

## How to work

1. Draft with the `technical-writing` skill. Review with the `unslop` skill.
2. Check system claims against the code or a running service. Label a proposed change as a proposal.
3. Replace stale guidance when you update it. Keep one current version.

## Length and presentation

Give readers enough detail to complete the task. Keep details that directly support it.

| Information                                                | Format                                                                                              |
| ---------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Architecture, flow, sequence, data relationships, or state | A Diagram Design figure when it explains more than prose. Use the skill's artwork and layout rules. |
| Comparison, inventory, measurements, or evidence           | A Markdown table                                                                                    |
| Commands, code, or file trees                              | A fenced code block                                                                                 |
| A short warning or note                                    | A block quote                                                                                       |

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
