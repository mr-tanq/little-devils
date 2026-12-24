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
