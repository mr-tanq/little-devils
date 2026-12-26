# Fact check status
This file contains spoilers.

The first 248 questions were written for this game. An automatic check (`npm run lint:content`) covers structure only: one right answer, no duplicates, sensible ranges, mechanic and category counts. It cannot tell whether a fact is true.

| Status | What it covers |
|---|---|
| Checked against web search summaries | About 55 of the less obvious facts, mostly Greece, Poland, the Netherlands and the odd-facts category |
| Not looked up | The remaining common-knowledge items, for example the release order of the four video games and what holds a stroopwafel together |
| No outside fact involved | Social prompts, logic, observation and the picture rounds, which describe drawings made for this game |

The Wikipedia page names attached to questions are pointers for a human reviewer. **The pages themselves were not opened**, because the build environment blocked them. Treat them as places to look, not as proof.

Last batch looked up: Afsluitdijk (32 km), knocker-ups and pea shooters, fierljeppen, Oxford (teaching by 1096) and Tenochtitlan (1325), Rysy, Miffy/Nijntje, New Amsterdam (1664), pepper heat order. All agreed with the text in the game.


## December expansion (155 questions, ids `xp-dec26-…`)
Every one of the 125 items with a factual or logical answer was read through once more for a wrong key, a second right answer or a loose claim. Eight of the less obvious ones were also checked with a web search. The linked pages were not opened. Reworded because of that: pick-021, pick-027, pick-034, fake-010, fake-017.

## Picture rounds (32 questions, ids `vx-…`)
They replace the first 30 picture questions in every game. Files, sizes, stages, proof boxes and the whole flow were checked by program. Whether each answer matches its picture rests on the pack's own review: nobody looked at them here, so the owner can play.

## Quality pass (50 questions, `question-quality.ts`)
Replaces 50 existing questions by id; the bank stays at 405. All 50 were read through for a wrong key or a second right answer. Seven of the less obvious facts were checked with a web search and agreed; the linked pages were not opened.

The dates behind `xp-dec26-order-003` were all confirmed by web search. Questions that give each other away are listed in `apart.ts` and never share a game.

## The Devil's Choice (57 questions, `choice.ts`)
Written for the eight subjects of the vote, mostly sport, gaming and the darker facts. They were read through and pass the automatic check. **They were not looked up anywhere.**

## Replay Expansion II (504 questions, ids `v3-…`, `replay-expansion-ii.ts`)
Added to the 462 that were there: 966 in all. None of the old ones changed. The pack was checked by its makers against another expansion of 504 questions as well. **That one was never added to this repository**, so nothing here was compared with it.

All 504 were read through once for a wrong key, a second right answer, a question that says its own answer, and a fact the bank already asks. **They were not looked up anywhere**, and the linked pages were not opened. No question repeats an older one. Those that give each other away are in `apart.ts`.

25 were corrected under their own id, with the same mechanic and category:

| Why | Which |
|---|---|
| Wrong key | pop-015 |
| No single right answer | brain-013, brain-037, wtf-047 |
| Wrong step in the explanation | brain-016 |
| The question said the answer | world-012, gen-006, gen-010, pop-027, pop-049 |
| Nothing to guess | gen-070, wtf-059 |
| Too long for the screen | brain-003, brain-011, brain-018 |
| Wording only | brain-032, brain-038, wtf-001, wtf-014, food-029, food-032, gen-044, pop-006, nl-045, nl-053 |

## Replay Expansion III (504 questions, ids `v4-…`, `replay-expansion-iii.ts`)
Added to the 966 that were there: 1,470 in all. None of the old ones changed. The pack counts on another 504 (the first Replay Expansion) and speaks of 1,974. **That one is still not in this repository.**

All 504 were read through once, the same way as the ones before, and compared with the whole bank by program and by eye. **They were not looked up anywhere**, and the linked pages were not opened. No wrong key was found, and no question repeats an older one. Those that give each other away are in `apart.ts`.

39 were corrected under their own id, with the same mechanic and category:

| Why | Which |
|---|---|
| The question said the answer | gp-020, gp-030, world-056, pop-035, pop-036, pop-041, pop-051, gen-014, gen-026, gen-037, gen-045, wtf-018, wtf-066 |
| A second right answer, or a wrong description | gen-030, gen-053, gen-060 |
| Nothing to guess | gp-037, gen-016, wtf-022 |
| Choices that gave themselves away | world-032, pop-026, gen-009, gen-050, gen-055, gen-056, gen-058, food-012, wtf-068, nl-014 |
| Wording only | gp-018, gp-046, nl-006, pop-004, gen-002, food-003, wtf-020, brain-016, brain-029, read-017 |

## Replay Expansion I (504 questions, ids `dc-…` and `v2-…`, `replay-expansion-i.ts`)
The one that was missing above. It came with the quality audit, and it goes on top of the 1,470: 1,974 in all.

All 504 were read through once, the same way as the other two, and compared with the whole bank by program and by eye. **They were not looked up anywhere**, and the linked pages were not opened. Those that give each other away are in `apart.ts`. Six are about home and stay in `HOMELY`.

20 were corrected under their own id, with the same mechanic and category:

| Why | Which |
|---|---|
| The question or a choice said the answer | gp-034, nl-022, wtf-012, wtf-016, dc-travel-021 |
| A second right answer, or a wrong description | gp-042, gp-045, gp-054, nl-021, brain-001, brain-026, wtf-013, dc-nostalgia-008 |
| Choices that gave themselves away | gp-038 |
| Wording only | gp-046, nl-010, nl-044, nl-045, food-031, dc-music-029 |

In 120 more, the explanation was only the answer again. They have a real one now, written from general knowledge: **those lines were not looked up either.**

## Quality audit (17 questions replaced by id)
One in `choice.ts`, two in `replay-expansion-ii.ts`, fourteen in `replay-expansion-iii.ts`. Each still had the exact text and fingerprint the audit expected, so nothing newer was overwritten. Category, mechanic, difficulty and subject are the same. The new text is the audit's own, word for word, and so are its sources; the pages were not opened here.

The audit's list of 42 lookalikes: most share only their wording and ask different things. The real ones are in `apart.ts`, or went away with the replacements.
