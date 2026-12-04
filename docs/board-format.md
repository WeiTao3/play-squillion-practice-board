# Daily board format

Each day's board is one JSON object, released at midnight UTC+14 on its date so every time zone sees the new board on its own calendar day:

```json
{
  "n": 9,
  "date": "2026-12-03",
  "max": 700,
  "rounds": [
    {
      "p": "Name a kind of example",
      "a": {
        "100": "rarest answer|another rare one",
        "85": "very rare answer",
        "60": "rare answer",
        "30": "familiar answer",
        "10": "common answer|another common one"
      }
    }
  ]
}
```

| Field | Meaning |
| --- | --- |
| `n` | Board number |
| `date` | Board date, `YYYY-MM-DD` |
| `max` | Best possible score on the board (700 when every prompt has an Ultra-rare answer) |
| `rounds` | Exactly 7 prompts |
| `rounds[].p` | Prompt text |
| `rounds[].a` | Accepted answers grouped by points; each group is one string with answers separated by `|` |

The prompt and answers above are placeholders to show the shape. Real boards hold dozens to a few hundred accepted answers per prompt. A board is valid only if it has exactly 7 rounds and each round has a prompt and at least one answer group; otherwise the page shows "There is a problem loading this board."

If no board exists for today, the page falls back to the most recent released board.
