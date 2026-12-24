# Helping out

The most useful thing you can do is prove part of this wrong. So far the model has been checked by its authors and by other AIs, not by a human economist.

1. **Challenge a number.** Open an issue with the assumption's name, the value you think is right, and a source.
2. **Challenge an equation.** Say what it gets wrong and show a test in `tests/` where your version does better against real data. Section 8 of `docs/METHOD.md` lists what we know is weak. The best places to start: how much people get done per hour in very short weeks, how to staff hospitals and schools, and what savers do when taxes rise.
3. **Score the ledger.** `data/ledger.json` holds what the model expects for 168 countries from 2027 to 2036. When real numbers come out, compare them and tell us.
4. **Add a plan.** Plans live in `PLANS` in `engine/engine.js`. Plans from every point of view are welcome. Describe them the way their own supporters would.
5. **Fix the app.** Run `npm test`, `npm run build` and `python tests/room.py` before you send a change. The same checks run by themselves on GitHub.
6. **Fix a translation.** The words are in `app/lang.js`, one line for each language, in the same order as the English line.

If you change an equation, change it in both engines, and update `docs/METHOD.md`.

If a sentence in the app gives a number from the model, let the app work it out if you can. If not, check it after every change to the engine.
