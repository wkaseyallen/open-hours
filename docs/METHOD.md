# Method, version 4.0

This text describes the engine as it is on 24 December 2026, after the corrections in section 7. The model's numbers can be made again with `tests/findings.js`, `tests/export.js` and the engine itself.

## 1. Scope

168 countries, 97% of the world's people, one step a year from 2025 to 2080. For the United States also 50 states, 3,142 counties and 120,772 homes. Policies start in 2027 and phase in over 3 to 15 years. Money is in international dollars at 2021 prices.

Every scenario uses the same technology assumptions, the same population path (UN medium) and the same starting data. Only the 17 dials differ. The first year with data is 2025. *Now* on the map means the start of 2027 and shows the figures for 2026, the last year before any new policy.

## 2. One year in one country

Symbols: `K` tools and buildings, `N` people working, `h` hours a week, `A` know-how per effective hour, `p.x` an assumption. All 39 assumptions, with a low and a high value, are listed on the app's Method page.

**Output.** `Y = K^α · (A · h0^μ · (N · e(h) + Q))^(1−α) · (1 + v) · D(T)`, with `e(h) = (h/h0)^μ`. Below 20 hours a week an extra penalty grows, for handovers and training. `v` is the output gain from homes and open markets. `D(T) = 1 − damage · (T² − T₀²)`.

With α = 0.35 and μ = 0.8, a 10% cut in hours costs about 5% of output at first and about 8% once investment adjusts. France's 39 to 35 hour reform cost less than that (hours −6%, output −1% to −1.6%). But no country has tested very short weeks. The model makes an hour in a 12-hour week about 15% more productive than an hour in a 36-hour week. The range for μ is 0.4 to 1.0, and 1.0 means no such gain. See the weaknesses below.

**Robots.** `Q` is the work of robots, counted in full-time people. `q = robots · 100 h · p.botQ / h0` and `Q = c·q/(q + c)`. The ceiling `c` is `p.phys/(1 − p.phys) · N · e(h)`, where `p.phys` is the share of work that is bodily (40% in the United States, from ILO hours in 14 industries and our estimate for each). So robots never do more than 40% of all work. The ceiling shrinks when people work less: a robot cannot take over the thinking and caring that people no longer do. In the plan robots do 23% of American work in 2047 and 35% in 2061. The world fleet is `0.1 · (p.bots/0.1)^(1.22 · (1 − e^(−(year − 2026)/14)))` million: about 0.1 million in 2026, 1 million in 2030, 10 million in 2035 and `p.bots` in 2050. Goldman Sachs (September 2026) expects 0.9 million shipped in 2030 and 6.5 million in 2035; Morgan Stanley 13 million in use in 2035. For 2050 the forecasts are 300 million (UBS), 648 million (Citi) and about 1 billion (Morgan Stanley). We start from the lowest, with a tenth of it as the low case. The robot dial then adds up to 50%. In the plan, after slippage, that is 38% more: 415 million robots in 2050, not 300 million. Robots are shared out by output, and hardly at all where people earn little. Each costs $10,000 a year. If few people own them, inequality rises. The shared fund takes away up to 80% of that rise.

**Know-how.** `A` grows by the frontier rate, plus a fixed country difference, plus catch-up `β · ln(A_frontier/A)`, plus skills from childcare and schools, minus 0.02 times the surtax. The country difference is solved for each country (`pipeline/calibrate.js`) so that output per person of working age grows over 20 years at the rate given by a small rule learned from 1950 to 2025 (`pipeline/learn_growth.py`): `2% + 0.21·(own growth in the last 20 years − 2%) + 0.24·(growth of the region in the last 10 − 2%) + 0.002·gap + 0.015·(schooling above what is usual at that income)`. The coefficients are fitted on every start year whose outcome is known. The years 2026 to 2031 follow the IMF's October 2026 forecasts for each country and fade into the rule by 2035. The United States is the frontier and keeps the frontier rate after that. The *Share the know-how* dial moves growth toward `p.fast` (3.6% a year, the 75th percentile of 15-year growth spells in poorer countries since 1995), scaled down where there is instability.

**Luck.** In the random runs each country also gets a growth surprise. Its size is set so that the 8-in-10 range of output per person after 20 years is as wide as the misses this rule made between 1985 and 2025: about ±30% for rich countries, ±45% for middle-income and ±60% for poor ones (log points). One twentieth of it is shared by all countries, as in the past misses.

**Frontier.** `g = (tfp · R^ε + ai · ramp · (0.5 + 0.5 · R^ε)) / (1 − α)`. `R` is world research spending divided by how much know-how has grown since 2025. So the more is known, the more research the next step takes, and growth cannot feed on itself without end. Shorter hours lower output, which lowers research spending, which slows the frontier. That cost is included.

**Hours.** The goal is the lowest number of work hours at which the protected person still lives as well as in 2025. By default that is the person in the middle. Each year the model works out how far hours could fall while that person's spending stays at least 2% above its 2025 level, given last year's taxes and programmes. The 2% is a reserve, so that the person in the middle never drops below today. If the full yearly step fits, it is taken. If not, 60% of what fits is taken. Hours move toward that in steps (30% of the way each year), because laws do not jump. A full time dial allows a fall of at most 4% a year (`p.pace`), less in poorer countries, where income must grow first. Hours stop at the target. With the time dial at zero, hours follow the slow drift seen across countries.

**Home, and every home.** The country model works with the average for two working-age adults: `2 · share of working-age people with a job · average hours per worker`. The goal is stricter: no home above 20 hours in total. Some homes work less than the limit, so the average must fall lower than 20. From the 120,772 homes we find how low: about 17 hours in the United States, less where fewer people have paid work (`every(e)` in the engine). Version 2 used an average of 20 as the goal, and so gave a date about three and a half years too early. The goal is judged at today's share of people with a job. So if a dial costs jobs, that does not count as progress. For arrival in poorer countries the person in the middle must also have $28 a day, the World Bank's line for prosperity.

**Homes.** Each county gets one made-up home for about every 1,000 real ones. Income is lognormal with the county's middle and average income (ACS 2015-2019), and wider in the lower half by one number (1.355) that makes the national poverty rate come out right. Age, children, number of adults, jobs and employment follow the county's figures. Hours are scaled so that homes of working age add up to the national average. Every home has a place in the national line of incomes, and the country model tells what that place in the line can spend in any year. Shorter weeks spread from home to home: the share that has changed is `(average then − average now)/(average with a 20-hour limit − average now)`, and each home has its own turn. The same change can be written as a law that shortens the longest weeks first; the page *What to do here* shows that schedule.

**Three kinds of light.** Amber: the home works more than 20 hours a week. White: 20 hours or less. Grey: nobody there has a paid job. Today 18% of homes of working age are at 20 hours or less, and in three out of four of those nobody has a paid job. That can be study, care, illness, choice or bad luck. So a home at 20 hours or less today is often a poor one, and the count of such homes says little without the money beside it.

**How fast is this?** Hours per worker fall 3.4% a year on average from 2027 to 2060 in this plan (3.9% a year from 2037 to 2057, up to 4.0% in the fastest years). That is the speed we chose, and it is the number that matters most. No country has done it. The longest fast fall on record is 2.0% a year for 25 years, in France and the United States from 1913 to 1938, much of it in the Depression, and hours rose again by 1950 (`data/hours.json`). Since 1950, of 62 countries with data, the fastest fall in yearly hours per worker over any 20 years is 1.3% a year, in Denmark from 1967 to 1987; France, Norway and South Korea are close behind (`pipeline/pace.py`, Penn World Table 10.01). Over ten years the record is 2.0%. At 3% a year the last American home gets there in 2070, at twice the record since 1950 (2.6%) in 2075, at that record itself long after 2080. The random runs draw it between 1.3% and 5%.

**The soonest year at any speed.** Because the speed is a choice, the app also shows a date that does not depend on it. `E.soonest` runs the same plan at 3%, 4%, 5%, 6%, 8% and 12% a year, then looks closer around the best. For the United States the answer is 2056, at about 5.5% a year. Faster is not sooner. Cut hours too quickly and the country is too poor to go on, so it waits. This date is a real result of the model: it moves with robots, AI and the other reforms. With the hours rule alone it is 2063.

**Free time.** `168 − 74.9 − h − commute − unpaid work`. Sleep, eating and washing take 74.9 hours. Commuting is 0.9 hours for every 8 worked, up to 20% less with the homes dial. Unpaid work starts at 21 to 25 hours by income group.

**Essentials made at home.** For each country, the share of food, energy and factory goods bought abroad (World Bank trade figures; the size of demand is estimated). `Self = 100 − 100 · (0.40 · food + 0.35 · energy + 0.25 · goods)`. The local dial cuts these by up to 35%, 15% and 30%. Clean power cuts energy imports by 6% a year at full setting, because sun and wind are home-made. Trading hubs such as the Netherlands look more dependent than they are, because goods that only pass through are counted. Making more at home costs up to 1% of output for a country that imports 30% of its economy. The OECD (2025) puts the cost of pulling production home everywhere at more than 5% of world output, without making supply reliably steadier.

**Budget.** Spending by dial (share of the economy at full setting, rich country): dividend 10.5 net of cash help it replaces, services 3, fund 3, budget gap about 2.5 (US only, 6 at most), science 2.5, world fund 2, clean energy 1, community 0.7, homes 0.4, jobs 0.4, robots 0.3, local 0.5, health 0.7 in the United States to cover people without insurance, and up to 3 elsewhere where public spending is under 7%. Income: land tax, carbon fee of $80 a tonne, 4% of the shared fund, and 55% of health savings. The remainder is a flat surtax: the same extra rate of income tax for everyone. In the United States it peaks at 13.9% of the economy in 2036 and is 12.3% in 2047. With land and carbon the new taxes are 16.9% and 15.4%. Poorer countries run smaller programmes. Everything raised is taken out of what people can spend. If more comes in than is needed, the rest pays down debt in the United States and goes back to people elsewhere. Half of what goes into the fund and into closing the budget gap becomes new investment.

**Debt.** The budget dial raises enough each year to stop US debt growing faster than the economy, judged by smoothed growth. Because hours fall and growth slows, that is not quite enough: debt still climbs from 99% of the economy in 2025 to 111% in 2036, stays near 110% until 2050, reaches 116% in 2061 and is 109% in 2080. Under today's rules it is 116% in 2036, 121% in 2047 and 149% in 2080, and still rising.

**Free services.** Childcare, health cover and classes are not money to spend, so they are not counted in any spending figure or in the poverty rates. They come on top: about $1,400 a person a year in the United States in 2030 and $3,400 in 2047. For happiness and for the living standard goal they count at 80% of what they cost. The 80% is our judgement.

**Work response.** Employment is multiplied by `((0.70 − surtax)/0.70)^η` and by one minus the income effect of the dividend. Childcare raises women's employment. In the plan the share of working-age Americans with a job falls from 75% to 71% by 2047.

**Fairness and poverty.** Spending per person is lognormal. A share `b` is handed out equally, so `Gini' = Gini · (1 − b)`. The share of people below a line `z` with mean `m` is `Φ((ln((z/m − b)/(1 − b)) + σ²/2)/σ)`. Mean spending is set so that the 2025 poverty rate matches the survey. Into `b` go 70% of the dividend (the rest replaces cash help that exists today), money left over outside the United States, and 65% of the world fund's money.

Four dials also cut the Gini by a flat number of points at full setting, whatever the country: land tax 1.2, open markets 1.0, homes 0.6, sharing the work 0.5. These are our judgement, with no equation behind them. They matter: without them the American date is 2063 in place of 2061, the soonest date is 2058, and 229 million people live in extreme poverty in 2047, not 203 million.

**Reach.** Payments do not find everyone. In the poorest countries they reach 80% of the poor (`p.reach`, range 60% to 95%), in rich countries 98%, and in between it rises with income. The poor who are missed get nothing.

**World fund.** Rich countries pay up to 2% of output. Money goes to countries under $12,000 a person, by need, with 20% lost on the way and a cap of 20% of the receiving economy. What a country cannot use goes to the others by need. If nobody can use it, rich countries pay in less the year after. The plan uses half of this dial, so up to 1% of output: about $900 billion in 2037 and $850 billion in 2047. No country gives 2% of its economy today, and only a few give more than 0.7%.

**Health.** Life expectancy follows the UN path plus extra closing of the gap to the best countries, at up to 2 points of the gap a year.

**Happiness.** Changes in the 0 to 10 life evaluation come from log spending power with free services at 80% of cost (0.35), weekly hours freed (0.02 an hour, up to 20), community (0.25), life expectancy, unemployment and relative poverty. Our own comparison of 145 countries gives −0.020 (standard error 0.009) for each extra weekly hour at the same income, and 0.53 for log income. Within countries over time the hours effect is not visible, so treat it with care.

**Nature.** CO2 for each dollar of output falls at a blend of the country's own trend and 3% a year, plus up to 4.5 points from the clean energy dial. Warming adds 0.45 °C per 1,000 billion tonnes plus a small term for other gases, from 1.37 °C in 2025.

**Doing too much at once.** Every dial except the time and budget dials (rules, not programmes) and the two world dials is multiplied by `1 − 0.25 · (average dial setting)`. Large programmes slip. This is our judgement.

## 3. The 119 measures

22 come from the engine. The other 97 are World Bank and partner statistics. Life expectancy for women and men moves with the engine's figure. Health cover and medical bills are moved by the health dial directly. Each has a target (the average of the ten best rich countries with over a million people), a usual closing speed (the median country, 2005 to 2025) and a fast speed (the fastest fifth). A plan moves the speed from usual toward fast. So no measure moves faster than one country in five has already managed. Where the usual speed failed the test below, we assume no change without a plan.

## 4. Tests against the past

**Growth, from 41 start years.** The growth rule was given only what had happened before each year from 1985, for 124 countries, and asked about the next 5 to 25 years (16,045 forecasts, `pipeline/learn_growth.py`).

| Years ahead | This rule | Every country grows 2% a year | The last 20 years go on |
|---|---|---|---|
| 5 | 10% | 11% | 11% |
| 10 | 16% | 17% | 20% |
| 15 | 21% | 23% | 28% |
| 20 | 24% | 28% | 37% |
| 25 | 28% | 33% | 47% |

- The figures are average misses in log points. Weighted by people the lead is larger: after 20 years 28% against 38% and 34%.
- The rule of version 2 lost to "2% a year" in this test. That is why it was replaced.
- About 15 forms of the rule were compared on these years, so the lead is probably a little flattering.
- Ranges built from past misses at the usual 10% and 90% points held the truth only 70 times in 100 after ten years. At the 5% and 95% points they held it 82 times. We use the wider ones and call them 8 in 10.

**The whole model from 2005.** Start in 2005 with only what was known then, and run to 2025. AI is switched off and the clean energy trend is set to the 2005 trend.

| | Version 3 | Version 2 | "Nothing changes" |
|---|---|---|---|
| Output per person, 168 countries (average miss) | 30% | 32% | 53% |
| Work week | 2.3 hours | 2.2 hours | 2.5 hours |
| Extreme poverty rate | 4.9 points | 6.1 points | 9.7 points |
| Happiness (0 to 10) | 0.65 | 0.65 | 0.70 |
| Life expectancy, 2012 to about 2024 | 1.4 years | 1.4 years | 3.0 years |
| World CO2 in 2025, billion tonnes. Real: 37.8 | 37.7 | 37.3 | 28.3 |

- American output per person came out within 1%. That is partly luck: American happiness missed by 0.8 points.
- World output per person came out about 17% too low, because China and India grew faster than history suggested.
- This tests today's rules. It cannot test the plan. Nobody has cut hours this fast, so the fall in hours, which sets the date, is untested.

**Homes against the census.** The poverty rate of each county was not used to build the homes. In the 174 counties with at least 150 lights the average miss is 2.7 points (correlation 0.83). With smaller counties the miss is 3.8 points (0.71). This is only a partial test, because each county's incomes were used, and incomes largely decide poverty.

**Official forecasts.** Under today's rules US debt comes out at 116% of output in 2036; the Congressional Budget Office says 120%. American growth is close to the official figures until about 2031. After that it is higher here, because the model lets robots work: output grows 3.3% a year from 2045 to 2050 (3.0% per person). Without robots it would be 1.9%. Economists asked in 2026 gave 2% to about 4% a year by 2050, depending on AI (Karger and others). The plan leans on this faster growth.

**A ledger of forecasts.** `tests/ledger.js` writes down what the model expects under today's rules for 168 countries and six years, 2027 to 2031 and 2036: output per person, extreme poverty, hours per worker and CO2 per person. Each has a range that should hold the truth 8 times in 10. The file is `data/ledger.json`, dated 24 December 2026. The Proof page shows its fingerprint (SHA-256). If one number is changed later, the fingerprint no longer fits. When the real numbers come out, anyone can type them in and score the model.

**All results in one table.** `node tests/export.js` writes every place, both sets of rules and all main results to one CSV file, with units in the column names.

**The 97 statistics.** For the 97 statistics, the closing-speed rule beat "no change" for 64 of the 87 we could test, with a median improvement of 12%. Institutions, jobs and prices are close to unpredictable.

**The web of work.** Flows between 71 industries are the 2023 Use and Make tables of the Bureau of Economic Analysis, turned into an industry-by-industry table. Work hours per industry split the ILO's sector totals by pay. "Where a home's hours go" multiplies hours per dollar by the Leontief inverse, with imports taken out. "What if it stopped" is the standard extraction test: the drop in all output if an industry neither buys nor sells.

## 5. How the plan was chosen, and the mind

The plan in the app came out of an early search over the dials, rounded. It is not the best plan the model knows.

**The mind** (`engine/mind.js`) keeps looking for a better one. For the place it works on, it raises `2100 − year of the goal + (score on the eight goals in 2047)/7`, counted 60% with normal AI and robots and 40% with little of either. With *The poorest are protected* on, a plan loses points if the poorest tenth of the place, or the share of the world in extreme poverty, does worse in 2047 than in the plan it started from.

1. *Propose.* Six ways of making a new plan compete. The ones that bring gains are used more.
2. *Guess.* Three small neural networks (25 inputs: 17 dials and 8 facts about the place; two layers of 24; 6 outputs) guess the date, the goals and the four numbers about the poorest. How far the three disagree says how unsure they are.
3. *Run.* The real engine runs the plan for 168 countries to 2080, twice.
4. *Learn.* The networks train on the difference. What they learn in one country is used in the next.
5. *Attack.* Every 120 tries the best plan meets random worlds, a crash, a pandemic and a supply cut. If it does worse there than the plan it started from, its changes are cut in half.
6. *Improve itself.* It changes its own search settings, races the new version against the old one from the same start on the same practice countries, and keeps the winner only if it does at least 12% better.

`tests/mind_exam.js` is its exam: five countries it has never seen, with the same start and the same number of tries. The gain is in points of the mind's own score, where one point is one year.

| | After 25 tries | After 100 tries |
|---|---|---|
| Turn one dial at a time | 0.18 | 0.58 |
| The mind, new-born | 0.61 | 1.03 |
| The mind, after 5,096 practice tries on other countries | 0.88 | 1.11 |

So practice helps most at the start: 43% more gain in the first 25 tries, 8% more after 100. After 100 tries it finds about twice what the simple search finds. Three runs, five countries: a small exam. The version shipped with the app is the practised one, and it keeps learning in your browser. What it learns there stays in that browser. It does not come back to us or to other users.

**A plan for every place.** `tests/library.js` let the practised mind work on 168 countries (50 tries each), the 50 states and the world. The results are in `data/plans.json`, and the app opens them with *The AI's plan*. Where a country gets to the goal with both plans, its own plan is 1.2 years sooner on average, and in the middle country the person in the middle has 3% more in 2047. It brings no new country to the goal by 2080, and China, which arrives in 2080 with the app's plan, just misses. So a good deal of searching buys a small gain: the few big reforms do most of the work. These plans keep the poorest protected as described above, but some lower the jobs, community or health dial. Fifty tries is a short search, so they are good plans, not the best ones.

**What it found for the United States** (`tests/guard.js`, 500 tries each way):

| | The app's plan | The mind, poorest protected | The mind, anything goes |
|---|---|---|---|
| Every home at 20 hours | 2061.0 | 2060.0 | 2058.2 |
| With little AI and few robots | 2079.6 | 2077.0 | 2070.4 |
| Middle person's spending, 2047 | $31,300 | $31,400 | $31,200 |
| Americans below half of 2025's typical income, 2047 | 7.5% | 7.4% | 12.0% |
| Average score on the eight goals, 2047 | 85.2 | 84.1 | 81.4 |
| World in extreme poverty, 2047 | 203 million | 194 million | 374 million |

So the app's plan is not the fastest the model knows. Left free, the search drops the dividend and the world fund. That brings the date almost three years closer and leaves 171 million more people in extreme poverty. This is why the protection is on when the app starts, and why people should decide what counts.

**Who can act.** `WHO` in `engine.js` splits each dial between city or county, state, nation and countries together, following who controls what under United States law. The shares are our judgement.

**States, counties and your own places.** Each is a copy of its country's record with its own population, income and poverty. A US state also has its own life expectancy (CDC, 2021), CO2 per person (EIA, 2024) and share of adults at work, scaled so that all states together match the nation. A county has its own share of people at work, unemployment, and the number of people within 50 miles. Spending is assumed to rise with the square root of output per person. Work hours are the national average unless you change them. They never count twice in world totals.

States and counties follow the nation. The states reach the goal between 2058 (Mississippi) and 2062. They differ because more or fewer of their people work, not because of anything the state does. A low share of people at work makes the date earlier, and that is no sign of success.

**Work by kind.** Jobs and hours in 14 industries are ILO figures. After 2025 the total comes from the model, and each industry shrinks by how much of its work is bodily (robots) or thinking (software) and how far those have come: weight `share · e^(−2.2 · bodily · m − 1.1 · thinking · soft)`, where `m` is the robots' part of all work. The shares of bodily and thinking work are our estimate. It is an illustration, not a sector model.

**Near and far** (`engine/supply.js`). For 14 needs, the share made within a circle of `P` million people is `1 − e^(−(P/S)^0.6)`. `S` is how many people one producer serves: small for a school or a repair shop, large for a chip plant. It has a value for today and one for the best small-scale tools. All 28 are our judgement and can be changed in the file. Making less in one place costs more: each halving of scale adds about 7% (cost ∝ scale^−0.1). Food from within 50 miles is also limited to about 4 million people, by land. The share of the essentials made nearby adds up the needs a person cannot go without, with typed weights: food 26%, power and water 20%, health and care 19%, making things 10%, and so on. It counts where the work is done. It does not count where medicines, spare parts or diesel come from. Do not use it for emergency planning. If you know your county's job figures, type them in and they replace the average.

**The vital few.** Items are sorted by size. The first few that together reach 80% are the vital few. The same rule applied inside them gives the few within the few. For reforms the size is measured by the mind's score, where one point is one year or seven points on the eight goals. There are two ways, and they give different lists. *What to do here* takes each reform out of the full plan. The Pareto lens starts from the hours rule and a balanced budget and adds the best reform each time. The time rule is left out of the first list, because without it the goal never comes at all. In the United States, taking out the budget rule, the world fund, childcare, the community dial or the essentials dial makes the score a little better. They are in the plan for other reasons: lower debt, less poverty abroad, and help for families and towns.

## 6. The stress test

A shock adds a yearly number to output, unemployment, life expectancy, inequality or know-how for both economies. *A crash like 2008* and *A new pandemic* use what happened in the United States after 2007 and 2019, against its earlier trend, applied to every country in the same year. *Supply lines snap*, *AI takes jobs fast* and *The world splits into blocs* are made-up scenarios, not forecasts. Their sizes are printed in `SHOCKS` in `engine.js`. The jobs dial closes up to 60% of extra unemployment. The dividend and the jobs dial together soften a fall in output by up to 30%, and cover for everyone saves a quarter of the lives lost. These three are our judgement. Hours do not jump back up when reforms are cancelled, although American hours did after 1938.

## 7. What a referee found, and what we did

In December 2026 a second AI, which had not written the model, was asked to be a hostile referee. Another one checked the facts in the texts. This is not peer review. No human economist has checked the model yet, and we would welcome it.

The referee ran the engine, took it apart and found real errors. We corrected these seven:

| What was wrong | What the engine does now |
|---|---|
| Robots could do more than half of all work, because their ceiling did not shrink when people worked less | Robots never do more than 40% of the work |
| With strong AI, growth fed on itself, and some runs ended in numbers without meaning | The more is known, the more research the next step takes |
| Most of the world fund's money vanished when a country could not use its share | It goes to other countries, or the rich pay in less |
| Taxes above what was needed vanished too | They pay down debt or go back to people |
| Losing jobs counted as progress toward shorter weeks | The goal is judged at today's share of people with a job |
| Free services were counted as money in people's pockets | They are shown on their own, and not counted as money |
| Payments reached every poor person | They reach 80% of the poor in the poorest countries |

We also changed three smaller things. Hours now fall only while the person in the middle has 2% in hand. US states have their own life expectancy, CO2 and share of people at work. Serbia and Montenegro had no CO2 at all in the data (in the 2005 data also Palestine), and we filled those gaps by hand.

What this changed for the United States: the date moved from 2058 to 2061. The person in the middle has $31,300 in 2047, not $32,300. For the world, 203 million people live in extreme poverty in 2047 with the plan, not 164 million. `tests/test.js` now checks that these errors do not come back.

The referee's strongest point was that the date is mostly the speed we chose. We agree. That is why the app now shows two dates: 2061 at the chosen speed, and 2056 as the soonest at any speed.

**What the hours rule does, and what the other reforms do.** The hours rule alone would bring every American home to 20 hours in 2065. The other 16 dials together bring that about four years closer (seven years at the soonest speed). What they mostly change is who gains. In 2047:

| | Full plan | Hours rule alone | Today's rules |
|---|---|---|---|
| Person in the middle, a year | $31,300 | $26,500 | $39,100 |
| Americans below half of 2025's typical income | 7.5% | 19.9% | 9.3% |
| World: people on less than $3 a day | 203 million | 499 million | 472 million |

## 8. Known weaknesses

1. **The speed is a choice.** Hours fall two and a half times as fast as any country has kept up for 20 years. The date depends on it more than on anything else.
2. **Nobody knows how productive very short weeks are.** We assume that an hour gets more done when the week is short. If it does not (μ = 1), the date is 2065, no speed brings it sooner, and the person in the middle has $26,100 in 2061, hardly more than today. Only the speed and the growth of know-how move the date more.
3. **One kind of work in the main model.** It treats an hour of nursing like an hour in a factory. A second model with 833 jobs and 28 services checks it (`docs/WORK.md`). With training as usual, schools miss 24 of every 100 hours in 2061 and the last homes arrive after 2080. With 3% more training places a year from 2030, everything is staffed and 2061 holds. Counted job by job the plan also needs 24% more hours in 2061 than the main model has. If that is right, the date is 2064. Pay by job, today's vacancies and migration are still missing.
4. **Money cannot leave.** The return on capital falls when taxes rise and hours drop, and savers do not react. If they moved their money abroad, the date would be later or people would have less. A second model (`docs/MONEY.md`) puts the loss at 0.6% of output by 2055.
5. **Prices and rates stand beside the model.** `docs/MONEY.md` adds inflation, interest rates, debt and simple banks for the United States. Nothing goes back into the main model. Migration is missing. Crashes, pandemics, trade walls and politics only appear when you add them in the stress test.
6. **The poorest countries are assumed to do better than their record.** The 33 countries under $5,000 a person with data grew 2.4% a year per person from 2005 to 2024. Under today's rules the model gives them 3.4% a year to 2045, and 4.2% with the plan. If they only kept their record under today's rules, 564 million people would live in extreme poverty in 2047, not 472 million, and 269 million with the plan, not 203 million.
7. **Robots.** Numbers follow bank forecasts that differ by a factor of three, and we test a tenth of the lowest. The robot dial builds over a third more robots than the forecast. No one has measured what a humanoid robot gets done in a normal week.
8. **Growth is on the high side.** After 2031 the United States grows faster here than in official forecasts.
9. The flat Gini cuts, the 80% for free services, the size of the open-markets gain and the slippage factor are judgement.
10. Everybody works up to the limit and nobody above it. A real law would allow overtime at a higher price.
11. Flat surtax only. A rate that rises with income would shift costs up and may discourage more at the top.
12. Happiness is poorly understood. The model did not foresee the fall in the United States.
13. The mind can only be as right as the model. Told to chase one number, it will also find its loopholes.
14. Unpaid work is an estimate by income group, not a country measurement.
15. The uncertainty runs vary the strength of effects, not the structure of the model. "Every time" in the app means within this model.
16. Land and capital owners' losses when prices adjust are not shown separately.
17. The homes are made up from the census of 2015 to 2019. They show how a county is spread out, not who lives there. A county's future follows the nation's: closing or opening factories are not in it.
18. The model assumes people always do part of the work, so it can never reach zero hours.

**How wide the ranges are.** In 300 random worlds, with all 39 assumptions drawn from their ranges, one in ten reaches the goal in the United States before 2058, the middle one around 2066, and one in four not by 2080. For the world in 2047, 8 in 10 random worlds have between 150 and 448 million people in extreme poverty with the plan (middle 278 million), and between 441 and 858 million under today's rules (middle 618 million). So 203 million is on the hopeful side of our own range.

## 9. The real town

When you open a town, the app loads four photos of the same place, each covering a smaller and sharper area, the outline and height of every building, the streets, the names of public places and the height of the land. It builds the town from these in your browser. No server of ours is involved.

| What | Real or made up |
|---|---|
| Photo, streets, names, outline of each building, height of the land | Real, from the sources below. Photos can be some years old |
| Height of a building | Real where Overture knows it. Otherwise guessed from its kind and size |
| Roof shape, windows, colour of walls, the tower of a courthouse or town hall | Made up |
| Trees | Placed where the photo is green. Their shape is made up |
| How many homes are amber, white or grey | From the model for the county (in the US) or the country |
| Which home is amber | Made up. Lots are drawn once and stay the same |
| Traffic | Moves with the model's working hours. Our estimate |
| Solar roofs | From the clean energy dial: 14% of roofs after 20 years under today's rules, up to 76% with the plan. Our judgement |
| Robots at work in town | The model's robots per 1,000 people, times the people in the town |

In the one-minute film a student has 33 hours of school a week until 2033, our round number for a US school week, and an average worker's week after that.

Photos: USGS (United States), IGN (France), PDOK (Netherlands), PNOA (Spain), swisstopo (Switzerland), basemap.at (Austria), GSI (Japan). Everywhere else: Sentinel-2 cloudless 2016 by EOX, which shows 10 metres a dot, so we paint streets and roofs over it. Buildings: Overture Maps. Streets and names: OpenStreetMap through OpenFreeMap. Land: Terrain Tiles.

## 10. Data

World Development Indicators to 2025 (through Gapminder's open-numbers copy on GitHub), UN World Population Prospects 2024, ILO modelled hours 2005 to 2027, World Happiness Report to 2023, Penn World Table 10.0 and 10.01, IMF World Economic Outlook October 2026, US Census American Community Survey 2015-2019 and 2013-2017 (through the usdata R package and a public copy), BEA Use and Make tables 2023 (through USEPA/useeior), BLS employment May 2021 with task ratings by Eloundou and others, GeoNames towns, US Census shapes, NASA Visible Earth pictures, Huberman and Minns (2007), Our World in Data copies. State figures are from BEA (output per person, 2025), the Census (poverty, 2023), CDC (life expectancy, 2021) and EIA (CO2 per person, 2024), copied from Wikipedia's tables.

**Filled in or typed by hand.** Missing values are filled from the five countries closest in income within the same region; `q` in `core2025.json` marks the survey fields that were measured. Typed in by hand: the CO2 of Serbia and Montenegro (and of Palestine in the 2005 data), the IMF forecasts, the state table, the long history of the American week, the share of bodily and thinking work in 14 industries, the 28 scales and the weights in `supply.js`, the split of powers in `WHO`, and the size of every dial.

## 10. The front room (version 5)

Eight towers stand for the 17 dials. Each floor is a third of the way to the standard plan. "Shorter weeks" sets how fast hours may fall: 1.3%, 2.6% or 4% a year. "Teachers and nurses" is not one of the 17 dials. It adds 1.5%, 3% or 4% more training places a year in the job model and decides whether the date holds.

| Tower | Dials at full height |
|---|---|
| Shorter weeks | time 1, jobs 1 |
| Teachers and nurses | the training repair in `docs/WORK.md` (United States only) |
| Children and health | services 1, health 1, community 1 |
| Homes near jobs | homes 1, markets 1 |
| Clean power nearby | clean 1, local 0.5 |
| Share the robots | bots 1, fund 1, floor 0.75 |
| Fair taxes | land 1, debt 1 |
| Science and the world | science 1, share 1, world 0.5 |

**The date.** The year when the last home in the place gets to 20 hours. In the United States it is only shown if schools and hospitals can be staffed. If they cannot, the page says after 2080 and why. **Hardest year:** the year from 2027 to 2060 with the most people who can spend less than in 2025. **New taxes** are the extra income tax, the land tax and the carbon fee together. Where every home at 20 hours is out of reach before 2080 and people are poor, the page leads with poverty, not with a date. **The plan applies to every country at once.** That is why a change here also moves poverty in the world, and the sentence says "if every country does the same". **Prices and debt** are those of the United States, also when a town is open.

**The challenges** are set from what the standard plan reaches in that place, so that each can be solved. **Beat the AI** uses the same score for both sides: one point for each year sooner, and one for each seven points on the eight goals in 2047. In the United States your plan must also keep schools staffed. The AI's plan does not have to.

**In the town**, solar roofs, new homes and lights follow the dials. New homes stand on plots where a second small house fits, clear of streets and neighbours, at most 1,400. How many is our picture, not a result of the model.
