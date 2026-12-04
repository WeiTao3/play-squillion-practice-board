# How the practice board scores answers

Squillion itself ranks answers by how many players typed them. The practice board cannot wait for a crowd before the first player arrives, so it estimates rarity in advance from how often a word appears in everyday English.

## Tiers

Each accepted answer gets one of five tiers from its estimated word frequency on the Zipf scale (log10 of occurrences per billion words, from the [wordfreq](https://github.com/rspeer/wordfreq) word lists):

| Tier | Points | Height | Estimated Zipf frequency |
| --- | --- | --- | --- |
| Ultra-rare | 100 | 10 m | below 1.8 |
| Very rare | 85 | 8.5 m | 1.8 to 2.5 |
| Rare | 60 | 6 m | 2.5 to 3.2 |
| Familiar | 30 | 3 m | 3.2 to 4.0 |
| Common | 10 | 1 m | 4.0 and above |

A timeout or a Pass scores 0.

## Adjustments

Raw word frequency gets a few things wrong, so the estimate is adjusted before the tier is set:

- **Phrases are rated by their rarest word.** Frequency lists over-rate some multi-word names (for example "dragon fruit" or "boston bull"), so a phrase takes the Zipf value of its least common word, with a small penalty for each extra word.
- **A trailing word that repeats the prompt is dropped.** On a cheese prompt, "Gouda cheese" is scored as "Gouda".
- **The obvious answers stay obvious.** Each prompt has a hand-written list of core answers. The first four are always Common, and the next eight are at most Familiar. Only those twelve can be Common, which stops a rare sense of a common word (a cocktail called "aviation", say) from being scored as an everyday answer.
- **Long-tail names cannot jump to the top on everyday words.** Extra accepted answers taken from a lexical database are capped at Very rare when every word in them is common.

## Matching what players type

The board accepts an answer when it matches an entry on the prompt's list after normalising both sides:

- lower case, accents removed, punctuation and a leading "the", "a" or "an" ignored
- simple plurals reduced (`-s`, `-es`, `-ies`)
- common UK/US spellings merged (`-our`/`-or`, `-ise`/`-ize`, `ae`/`e`)
- small typos forgiven: one edit for answers under 7 characters, two edits from 7 characters up (transpositions count as one edit)

A wrong or unknown answer costs nothing but time, as in Squillion. The first accepted answer ends the round.

See the board in action on [playsquillion.com](https://playsquillion.com/).
