# Open Hours for programs

Everything in the app can be run without the app: from JavaScript, from Python, from a link, on your own web page and from a saved file. No key, no server, no account. The model runs on your computer.

It is a model to think with, not a forecast. `docs/METHOD.md` says what it can and cannot tell you. Read it before you quote a number.

| You want | Use |
|---|---|
| Numbers in JavaScript | `engine/index.mjs` (example 1) |
| Numbers in Python | `python/openhours.py` (example 2) |
| To send somebody a plan | a link (example 3) |
| A live card on your page | an iframe (example 4) |
| To check or repeat a comparison | the JSON file (example 5) |
| A spreadsheet | the Excel or CSV file (example 6) |

`node tests/api.mjs` runs the JavaScript and Python examples below and compares what they print with what is written here.

## 1. JavaScript

Node 18 or newer, Deno (`--allow-read`) and browsers. No build step, no packages. The website carries the same files under `engine/` and `data/`, so a page can import them from any copy on a web server.

```js
import { run, compare, places, plans } from './engine/index.mjs';

const us = run({ place: 'USA', plan: 'open' });                 // the 20-hour home, 2025 to 2080
console.log(us.at(2047).hours_per_home.toFixed(1), 'hours a home');
console.log(Math.ceil(us.every_home_at_20 - .05), 'every home at 20 hours or less');

const c = compare({ place: 'KEN', plans: ['today', 'open', { name: 'Mine', dials: { health: 1, services: 1, share: .5 } }], years: [2047] });
for (const p of c.plans) console.log(p.name, Math.round(p.at[2047].middle_spending_usd), 'dollars a year,', p.at[2047].below_3_usd_pct.toFixed(1), 'percent below $3 a day');

console.log(places('ind').map(p => p.id).join(' '), '|', plans().map(p => p.id).join(' '));
```
```text
28.4 hours a home
2061 every home at 20 hours or less
Today's rules 2418 dollars a year, 14.3 percent below $3 a day
20-hour home 2653 dollars a year, 7.8 percent below $3 a day
Mine 2274 dollars a year, 16.3 percent below $3 a day
IDN IND US-IN | open half today growth nordic basic near week
```

**`run({ place, plan, assumptions, shocks })`** gives one plan in one place.

| In | What it can be |
|---|---|
| `place` | a code (`'USA'`, `'US-IN'`, `'WLD'`), a name (`'Kenya'`), or your own: `{ name: 'Mytown', in: 'KEN', people: 50000, income: 1.2, poverty: .8 }`. Income and poverty are shares of the country's average |
| `plan` | a ready-made plan (`plans()` lists them), `'ai'` (the best plan the search found for that place), a link, or your own: `{ name, dials: { time: 1, floor: .75 }, who_acts: [1, 1, 1, 1], options: { target: 20, keep: 1, guard: 0 }, pace: .04 }`. Dials go from 0 to 1 |
| `assumptions` | for example `{ ai: .001 }`. `assumptions()` lists all with their standard, low and high values |
| `shocks` | for example `[{ id: 'crash', year: 2030, size: 1 }]`. Ids: `crash`, `virus`, `robots`, `split`, `cut`, `cancel` |

| Out | What it is |
|---|---|
| `at(2047)` | all numbers of one year. `measures()` gives the unit of each and which way is better |
| `series`, `years` | the same numbers for all years, as lists |
| `every_home_at_20` | the year from which no home works more than 20 hours, with a fraction. `null`: not by 2080 |
| `by_tenth(2047)` | money to spend a year, from the poorest tenth to the richest |
| `raw` | the engine's own result |

**`compare({ place, plans, years, assumptions, worlds, seed, measures })`** runs several plans in the same place. Each comes back with `at` and `minus_today`. With `worlds: 60` every plan also meets the same 60 random worlds, and you get `ranges` (`low` and `high` hold 8 in 10 worlds) and `wins(a, b, 'hours_per_home', 2047)`: in how many worlds plan number a beats plan number b. That takes about a tenth of a second for each plan and world.

**`parse(link)`** and **`link(place, plan)`** read and write links. **`rerun(file)`** runs a saved comparison again (example 5). A mistake gives an error that begins with `Open Hours:` and says what to do.

Three things to know. US counties are not in here, because the app counts their money and hours in homes made from the census. `homes_at_20_pct` uses a short rule in place of the 120,772 homes of the app. For the United States the two are at most half a point apart, for a US state up to 3 points. `same_money_or_more_pct` is `null` for US states, and up to 1 point off for the United States.

## 2. Python

The Python engine is a second version, written separately. It needs only the standard library.

```python
import sys; sys.path.insert(0, 'python')
import openhours as oh

core = oh.load()
plan, today = oh.run(core, oh.PLANS['open']), oh.run(core, {})
for year in (2032, 2047, 2061):
    print(year, round(plan.pick('USA', 'home', year), 1), 'against', round(today.pick('USA', 'home', year), 1), 'hours a home')

slow = oh.run(core, {**oh.PLANS['open'], 'floor': 0}, {'pace': .02, 'ai': .001})      # your own dials and assumptions
print(round(slow.pick('USA', 'med', 2047) * 365), 'dollars a year for the person in the middle')
```
```text
2032 48.8 against 53.6 hours a home
2047 28.4 against 52.0 hours a home
2061 16.2 against 50.4 hours a home
34540 dollars a year for the person in the middle
```

The names of the results are the engine's own (`home`, `med`, `p3`, `le`). The first column of the table `KEYS` in `engine/index.mjs` lists them.

## 3. Links

A link holds the place, the dials and every assumption that was changed. Nothing is stored anywhere.

```
index.html#compare~USA-kkfkkkkkkkkkkaakk!pace=0.026!ai=0.01
           page    place     17 dials     changes
```

- **Page:** `core` (the map), `compare`, `horizons`, `plan`, `brief` and others.
- **Place:** a code of three letters, `US-` and a state, `WLD`, or `my-` and the number of a US county.
- **Dials:** one sign for each, `0` to `9` and then `a` to `k`: 0 to 20 steps of 5%. The order: time, jobs, floor, health, services, fund, land, debt, homes, clean, science, markets, bots, local, world, share, community.
- **Changes:** `pace` (the most that hours may fall in a year), `act` (who acts: city, state, nation, world, for example `1100`), `goal`, `keep`, `guard`, `d_floor=0.333` for a dial that is not a step of 5%, and any assumption by its short name.

```js
import { parse, link, run } from './engine/index.mjs';

const q = parse('https://example.org/index.html#compare~USA-kkfkkkkkkkkkkaakk!pace=0.026');
console.log(q.place, q.plan.dials.floor, q.plan.pace);
console.log(Math.ceil(run(q).every_home_at_20 - .05));
console.log(link('US-IN', 'half'));
```
```text
USA 0.75 0.026
2075
US-IN-7kfkkkkkkkkkkaakk
```

## 4. A card on your page

The compare page writes this code for the place and plan that are open.

```html
<iframe src="https://wkaseyallen.github.io/open-hours/embed.html#USA-kkfkkkkkkkkkkaakk!y=2047"
  title="Open Hours: United States" loading="lazy"
  style="width:100%;max-width:480px;height:500px;border:0"></iframe>
```

- It fits from 300 pixels wide. Keep the height at 500 pixels.
- `!y=2047` is the year it opens with. Readers can move it.
- It loads the engine and the list of countries, about 330 KB (120 KB packed), and sends nothing to anybody. There are no cookies.
- For a county or a place of your own, copy the code from the compare page. It carries the few numbers the card needs.
- `index.html?embed=1#…` and `index.html#embed~…` open the same card.

## 5. The saved file, and how to check it

"JSON, to run it again" on the compare page saves the version, every dial, every assumption, all results for 2025 to 2080 and, if you asked for them, the ranges with the seed of the random worlds. Anybody can run it again:

```
node tests/api.mjs open-hours-united-states-plans.json
```

or in a program:

```
import { rerun } from './engine/index.mjs';
const r = rerun(text);      // { same, compared, largest_difference, where, points_apart, not_checked, results }
```

`same` is true when all numbers agree to one part in a million and the version is the same. `not_checked` lists rows that need other models: schools and hospitals (`engine/work.js`), prices and interest (`engine/money.js`).

The shape of the file, as a JSON Schema:

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "title": "Open Hours comparison",
  "type": "object",
  "required": ["what", "schema", "version", "made", "place", "assumptions", "measures", "years", "plans"],
  "properties": {
    "what": { "const": "Open Hours comparison" },
    "schema": { "const": 1 },
    "version": { "type": "string" },
    "made": { "type": "string", "pattern": "^\\d{4}-\\d{2}-\\d{2}$" },
    "cite": { "type": "string" },
    "note": { "type": "string" },
    "units": { "type": "string" },
    "place": {
      "type": "object",
      "required": ["id", "name"],
      "properties": {
        "id": { "type": "string" },
        "name": { "type": "string" },
        "inputs": { "type": ["object", "null"], "description": "For a county or your own place: its country (par), millions of people (pop), output a person in dollars (y) and what else is known. Shares of the country's average: pov, co2. Years against the country: le" },
        "middle_z": { "type": ["number", "null"], "description": "For a US county: where its middle person stands in the national line from poor to rich" }
      }
    },
    "assumptions": {
      "type": "object",
      "additionalProperties": { "type": "object", "required": ["used", "standard", "low", "high", "what"] }
    },
    "measures": {
      "type": "object",
      "additionalProperties": { "type": "object", "required": ["name", "unit", "better"] }
    },
    "years": { "type": "array", "items": { "type": "integer" }, "minItems": 56, "maxItems": 56 },
    "plans": {
      "type": "array", "minItems": 1, "maxItems": 4,
      "items": {
        "type": "object",
        "required": ["name", "dials", "who_acts", "options", "pace", "every_home_at_20", "results"],
        "properties": {
          "name": { "type": "string" },
          "dials": { "type": "object", "minProperties": 17, "additionalProperties": { "type": "number", "minimum": 0, "maximum": 1 } },
          "who_acts": { "type": "array", "items": { "enum": [0, 1] }, "minItems": 4, "maxItems": 4 },
          "options": { "type": "object", "required": ["target", "keep", "guard"] },
          "pace": { "type": "number" },
          "every_home_at_20": { "type": ["number", "null"] },
          "results": { "type": "object", "additionalProperties": { "type": "array", "items": { "type": ["number", "null"] }, "minItems": 56, "maxItems": 56 } },
          "money_by_tenth_usd": { "type": ["object", "null"] }
        }
      }
    },
    "ranges": { "type": ["object", "null"], "required": ["worlds", "seed", "low_middle_high"] }
  }
}
```

## 6. Excel and CSV

The Excel file has the sheets Summary, Every year, Dials, Assumptions, Sources, By income (not for the world) and, if you asked for them, Ranges. Numbers are numbers. The differences on the first sheet are formulas. The CSV file is the sheet Every year, and lines that begin with `#` say what it is.

```
import pandas as pd
d = pd.read_excel('open-hours-united-states-plans.xlsx', sheet_name='Every year')        # needs openpyxl
print(d[d.Year == 2047].set_index('Plan')[['hours_per_home', 'middle_spending_usd']].round(1))

d = pd.read_csv('open-hours-united-states-plans.csv', comment='#')
```
```text
                       hours_per_home  middle_spending_usd
Plan                                                      
Today's rules                    52.0              39103.7
20-hour home                     28.4              31253.1
Half time, half money            40.4              39040.6
```

## How to cite

Open Hours contributors (2026). Open Hours, version 5. An open-source economy model. Give the link of the comparison, or attach the JSON file, so that others can run it again.
