# Play Squillion practice board

This repository holds the browser code and the scoring notes behind the free practice board on **[Play Squillion](https://playsquillion.com/)**.

## What is Play Squillion?

[playsquillion.com](https://playsquillion.com/) is an independent fan guide to **Squillion**, the daily word game at squillion.fun where the rarest accepted answer climbs highest. Every day the site publishes:

- [Squillion answers today](https://playsquillion.com/answers/today): all seven prompts of Today's Tree, with the top answer, the rare answers that scored well and the obvious ones to avoid, written up from our own daily climb.
- [Squillion hints](https://playsquillion.com/hints): one spoiler-free clue per prompt.
- [Squillion words and tiers](https://playsquillion.com/words): how rarity tiers, points and height work.
- [The archive](https://playsquillion.com/archive): one dated page for every tree we have played.

Play Squillion is not affiliated with squillion.fun or krillion.io.

## The practice board

The board at the top of the [home page](https://playsquillion.com/) is the site's own warm-up game in the same format as Squillion:

- 7 prompts a day, the same board for every player
- 1 second to read each prompt, then 25 seconds to type an answer
- the less common your accepted answer, the more points it scores
- every point lifts the squirrel 10 cm, so a perfect day is 700 points and 70 m
- free, no account, works on phones

Its prompts and answer lists are written for Play Squillion. They are not copied from squillion.fun, so practising never spoils the real tree. Past boards and their full answer lists are on [playsquillion.com/play/answers](https://playsquillion.com/play/answers).

## What is in this repository

| Path | What it is |
| --- | --- |
| [`practice-board/board.js`](practice-board/board.js) | The client script that runs the board: answer matching (case, accents, plurals, UK/US spellings, small typos), the 25-second clock, scoring and the end screen. |
| [`practice-board/climber.js`](practice-board/climber.js) | The climbing squirrel on the height gauge, drawn in code: a bounding gait with the paws pinned to the bark, a tail on a spring, pauses with a head turn or tail flick, and a head-first descent when a new run starts. |
| [`docs/scoring.md`](docs/scoring.md) | How each accepted answer gets its rarity tier. |
| [`docs/board-format.md`](docs/board-format.md) | The JSON format of one daily board. |

The script expects the page markup and the small `GFS` helper provided by the site's hosting engine (daily board data, saved runs, anonymous answer counts). It is published so people can read how the board works, not as a drop-in package.

No board data is included here, because future boards would spoil the game. Prompt lists and answers for past days are on the site.

## Link to Play Squillion

Copy-ready descriptions, link code and the logo are on [playsquillion.com/link-to-us](https://playsquillion.com/link-to-us). Questions or corrections: contact@playsquillion.com.

## License

The code in this repository is released under the [MIT License](LICENSE). The Play Squillion name, logo, artwork and site text are not covered by it.
