# The work inside the economy

The main model has one kind of work. This part has 833 jobs and 28 services in the United States, for every year to 2080. It answers two questions. What happens to my job? Can hospitals, schools, farms, trucks and power stations stay open while every home goes to 20 hours?

Code: `engine/work.js`, with an independent Python twin in `python/work.py`. Data: `data/work.json` and `data/hours.json`, made by `pipeline/work.py`. Tests: `tests/work.js` (14,717 checks) and `tests/work_compare.py` (639,441 numbers, largest difference 0.00000001). One run takes about 40 milliseconds.

## 1. The short answer

- **Farms, trucks, food, power, police: yes.** They have enough people in every year. They need fewer than today.
- **Hospitals and care: nearly.** With training as usual about 5 of 100 hours of hospital work are missing around 2044, and 4 of 100 in care for old people.
- **Schools and childcare: no, not with training as it is.** In 2061 nobody is there to do 24 of every 100 hours of work in schools and 16 of 100 in childcare. The last homes then do not reach 20 hours before 2080.
- **Training fixes it.** If training places grow 3% a year where people will be missing, planned ahead and started by 2030, everything is staffed and 2061 holds.
- **The main model is hopeful about hours.** Counted job by job, the plan needs 24% more hours of work in 2061 than the main model has (12% more in 2047). If that count is right, the date is 2064, not 2061, even with more training.

## 2. The data

| What | How the number is made | Source |
|---|---|---|
| People, pay, schooling, new people a year, exits, moves | 832 jobs as printed, 2024. Pay is the median | BLS Employment Projections 2024-34 |
| Which service a job works for | People by job in 247 industries, May 2022, added up to 28 services with hand-written rules (`service` and `gov` in the script). People sent by agencies are spread like the others in their job. The self-employed are assumed to work where employees do | BLS OEWS, May 2022 |
| Bodily, thinking, with people | Three counts, see below | O*NET 30.1, task list of O*NET |
| How far software can help | Share of a job's tasks that a language model speeds up by half, tools counted half. Average of people's and GPT-4's ratings | Eloundou, Manning, Mishkin and Rock (2023) |
| Hours a week | Averages of 11 job groups and 14 industries in 2025 (tables 23 and 21), spread inside each group by O*NET's work-week question | BLS CPS, O*NET |
| Age | Median age and share over 55, 2024. Found by name for 454 jobs with 147 million people, else the group's figure. Shown only, not used: retirement comes from the exit rates | BLS CPS table 11b |
| Better tools so far | Output per hour by industry, 1987 to 2019, averaged over each service's jobs | BEA and BLS integrated accounts |
| People by age to 2080 | Medium path | UN World Population Prospects 2024 |
| How fast training has grown | Four-year degrees by field, 2001 and 2022 | NCES Digest, table 322.10 |
| Soldiers | 1,395,000 in 2020. Everything else about them is the average of police, fire and guards | World Bank |

All files were read from public copies on GitHub: EIG-Research/ai-china-shock (projections, OEWS), aryalsushant/swytch-1b (age), t6aguirre/adaptive-capacity-index (O*NET), openai/GPTs-are-GPTs (task ratings, output per hour), kjhealy/nces-degrees, open-numbers (UN, World Bank), johnjosephhorton/kwow (jobs in 2012).

**What a job is made of.** *Activities*: 41 O*NET work activities, importance times level, squared, sorted by us into bodily, thinking and with people (caring, teaching, serving, persuading, leading, judging). *Tasks*: about 19,000 tasks, sorted by their first verb and what it acts on. These two agree across 774 jobs (correlation 0.86 for bodily, 0.75 for thinking, 0.68 for people). *Time*: the square root of the share of the day with busy hands times the share spent on the feet. Bodily is the average of the first two and the third. Weighted by hours, 37% of all work is bodily, 40% thinking and 23% with people. The main model assumes that 40% is bodily, so the two fit. The first two counts alone give 25%, the time count 51%.

**The 23% with people is what should stay human.** The model never gives it to a machine.

## 3. One year

For job `i`, service `s`, year `t`. `w` is a job's share of all work today, `x(i,s)` the part of it in service `s`.

**Wish.** `D(s) = people(s) · Π(1 + lift(s,d)·dial(d)) · price(s)^−0.5 · z^e(s)`. `people(s)` moves with the ages a service is for: all people, children under 5, 5 to 17, 18 to 24, health by age (children 0.46, 25 to 64 1, over 65 2.44, from CMS spending per person in 2020), and care (55% of it goes to people over 80 today, our estimate). `e(s)` says how much a service grows with income, from 0.1 for farm products to 1.3 for arts. `z` is solved so that all services together grow exactly as fast as the engine's output, chained year by year as GDP is. `price(s)` is the hours in one unit against the average, one year late. It is left out for health, schools, food, water, safety and government.

**What the plan adds** at full setting, our judgement: childcare +60%, care +25%, schools +10%, clinics +8%, hospitals +5%, science +60%, homes and roads +20%, power +15%, clubs +40%, and smaller ones listed in `pipeline/work.py`.

**Better tools.** `A(s) = e^(−g(s)·years)`. Each service keeps its own speed since 1987: schools 0.5% a year, doctors 0.6%, care 0.7%, hospitals 1.1%, trucks 1.4%, factories 2.2%, farms 2.6%. Building and childcare went backward in the statistics. We use zero. Years run faster when the engine's know-how grows faster.

**Software.** The engine says how much AI adds. We solve for one number, the share of time saved on a task it can help with, so that all jobs together give that gain. It is 45% in 2047 and 74% in 2061. No job loses more than 90% of its thinking part.

**Robots.** The engine says how large a part of all work they do. We share it out: `m = 0.95 · (1 − e^(−q·(1−p)²))` of the bodily part, where `p` is the part with people. So robots come late to jobs with much human contact.

**Hours left.** `W(i) = w(i) · Σ x(i,s)·D(s)·A(s) · ((body − robots + thinking − software)/f + people)`. `f` is the engine's gain per hour in a short week. Work with people does not get it: an hour with a child is an hour.

**The factor.** `k = hours in the engine / hours in this count`. Then every job is multiplied by `k`, so that the totals match in every year.

| k | 2030 | 2037 | 2047 | 2061 | 2080 |
|---|---|---|---|---|---|
| Today's rules | 0.99 | 1.02 | 1.07 | 1.11 | 1.08 |
| The plan | 0.96 | 0.93 | 0.90 | 0.80 | |

Under today's rules two very different ways of counting stay within 12% for 55 years. Under the plan they drift apart. The main model lets buildings and tools stand in for people when hours fall, gives every hour the short-week gain, and does not see that childcare and care take many hands. With `count: 'jobs'` the total is not corrected. People then make do with less, down to 2% above what the person in the middle has today, and what still does not fit makes the week longer.

**People.** The week in each job moves from today's to the plan's average. Long weeks come down first. `needed = hours / week`. Each year a share leaves work and a share changes job (BLS rates). New people come in. A job that needs a year or more of school can take in only as many as its training places gave, `lead` years earlier: 1 year for a certificate, 2 for a two-year or master's degree, 4 for a four-year or professional degree, 8 for doctors, up to 4 for an apprenticeship. Today's places are today's new people a year. For nurses that is 189,100. In 2024, 202,018 people passed the nursing exam for the first time (NCSBN), so the two agree. Other jobs can grow by up to 10% a year. If newcomers are too few for all, services we cannot do without come first. People nobody asks for stay where they are.

**Training as usual.** Where people are missing, places grow as fast as four-year degrees in that field grew from 2001 to 2022, but at most 2.3% a year, the growth of all fields. Health degrees grew 6.1% a year. Education degrees fell by 15%, so teaching gets zero.

**Open or not.** A service is open when at most 3% of its work has nobody to do it. The date for the last homes is the first year from the plan's date on when all 16 services we cannot do without are open and stay open for four years.

## 4. Results for the United States

| With the plan | Schools, missing in 2061 | Childcare | Hospitals, worst year | The last homes |
|---|---|---|---|---|
| Training as usual | 24% | 16% | 5% (2044) | after 2080 |
| **Train more** | 0% | 0% | 2% (2034) | **2061** |
| Longer weeks there | 0% | 0% | 1% | after 2080 |
| Machines there first | 16% | 9% | 2% | after 2080 |
| Train more, our own count of hours | 0% | 0% | 2% | 2064 |

- **Teachers.** 4.4 million now, 7.0 million needed in 2061, because each works fewer hours. That takes 600,000 new ones a year, not 314,000.
- **Train more** costs about $80 billion a year in 2037, $120 billion in 2047 and $140 billion in 2061, at $30,000 a place a year (our estimate, 15,000 to 50,000).
- **How soon?** With 3% growth a year from 2030 the date is 2061, from 2035 it is 2063, from 2040 2067, from 2045 2074. With 2% a year from now, 2063.
- **Longer weeks.** 19 million people in these jobs work about 24 hours in 2047, not 20, and 13 million work 15 hours in 2061, not 11. Only childcare is still short for some years around 2034 (7%). But without more training the longer weeks do not end.
- **The vital few.** 20 of 833 jobs make 80% of the gap: teachers of all kinds and those who run schools and childcare (about half), nursing assistants, nurses, practical nurses, counselors, social workers and specialist doctors.
- **Who changes job.** By 2061, 28 million people more than today's mix would suggest work in another kind of job, 17% of all. That is 0.8 million a year. Today 10 million a year change job anyway (BLS). Shops, restaurants, factories and warehouses shrink. Care for old people grows from 9 to 21 million, because the number of people over 80 more than doubles and a short week needs more hands.

**Other places.** States and counties get the national mix of jobs, scaled to their number of workers. We found no full table of jobs by state that we could use. Other countries have only 14 kinds of work (ILO). The page shows how those shift, and never that people are missing. What each kind is made of comes from American jobs, which fits poor countries badly.

## 5. Tests

**2012 to 2022.** We moved the jobs of May 2012 forward ten years with the same rules, using only output per hour up to 2012, and compared them with May 2022 (670 jobs, 80% of all people; how much the economy grew was given). For the 27 services the correlation is 0.65 and the average miss 4.2%, against 4.9% if you guess no change. For single jobs the correlation is 0.19 and the miss 19.9% against 21.0%. **So the model says something about services and little about one job.**

**Against BLS for 2034.** Under today's rules our changes go the same way as the official ones for the 22 job groups (correlation 0.61) and less so for single jobs (0.42). Ours are about twice as large. BLS sees more software developers. We see fewer.

**120 random worlds** (all assumptions drawn here and in the engine). In 91 the plan arrives by 2080. Training as usual keeps that date in 2 of them, more training in all 91. Work missing in schools when the plan arrives: 9% in the middle world, between 0 and 24% in 8 of 10. So our central 24% is at the high end. Farms, food, trucks, power and police miss at most 2% in any of them at that point. Our own count needs 83% more hours in the middle world, because many draws have strong AI, and a list of today's tasks cannot use that much of it.

## 6. A hundred and fifty years of hours

`data/hours.json` joins Huberman and Minns (2007), 14 countries from 1870 to 2000, full-time production workers, with the Penn World Table 10.01, 65 countries from 1950, all workers.

**Does our slow rule hold?** Without an hours law the engine lets hours fall by 0.08% for each 1% of growth per worker. We gave it the real growth and compared (average miss in %, log points).

| | Spells | Hours really fell | The rule says | Its miss | "No change" | "Same trend" |
|---|---|---|---|---|---|---|
| 14 countries, 1870 to 2000, about 10 years | 95 | 3.6% | 2.0% | 4.3 | 5.3 | 5.5 |
| The same, about 20 years | 111 | 10.3% | 3.5% | 9.3 | 11.8 | 13.4 |
| The same, about 40 years | 56 | 21.3% | 7.2% | 15.4 | 21.5 | 15.2 |
| 62 countries, 1950 to 2019, 10 years | 2,047 | 3.1% | 1.8% | 3.6 | 4.0 | 4.0 |
| 44 countries, 1950 to 2019, 20 years | 1,019 | 5.7% | 3.0% | 5.5 | 6.6 | 7.2 |

The rule has the right direction and beats both simple guesses up to 20 years. It is too timid for rich countries. There a value twice as large (0.09, not 0.04) fits best, so hours under today's rules may fall about twice as fast as the app shows. Since 1985 it is no better than "no change". The spells overlap, so there are fewer independent cases than the numbers suggest.

**The fastest falls.**

| | Fall a year | Hours a year | What happened |
|---|---|---|---|
| 5 years: Denmark 1970 to 1975 | 2.7% | 1,845 to 1,616 | Shorter legal weeks, longer holidays, more part-time work |
| 9 years: United States 1929 to 1938 | 3.1% | 2,316 to 1,756 | The Depression, short time, the first federal hours laws |
| 9 years: France 1929 to 1938 | 2.5% | 2,198 to 1,760 | The Depression, then the 40-hour law of 1936 |
| 10 years since 1950: Denmark 1967 to 1977 | 2.0% | 1,953 to 1,598 | As above |
| 16 years: Italy 1913 to 1929 | 2.0% | 2,953 to 2,153 | The eight-hour day, around 1919 |
| **25 years: France 1913 to 1938** | **2.0%** | 2,933 to 1,760 | The eight-hour law of 1919 and the 40-hour law of 1936 |
| **25 years: United States 1913 to 1938** | **2.0%** | 2,900 to 1,756 | The eight-hour day, the Depression |
| 20 years since 1950: Denmark 1967 to 1987 | 1.3% | | |

So 1.3% is the record since 1950, not of all time. The plan asks for 3.4% a year for 34 years, 1.7 times the longest fast fall on record. A large part of that record was forced by the Depression, and it did not last: by 1950 hours were back at 2,008 in the United States and 2,045 in France. The long series has seven dates before 1940, so the jump around 1919 is spread over 1913 to 1929 and was faster than the table shows. The causes in the last column are common history. This data does not prove them.

## 7. Assumptions

| Name | Value | Range | What it is |
|---|---|---|---|
| `tools` | 1 | 0.6 to 1.4 | Speed of better tools against 1987 to 2019 |
| `price` | 0.5 | 0 to 0.9 | How much more people buy when a service gets cheaper |
| `reach` | 0.95 | 0.8 to 1 | Most of the bodily work robots can ever do |
| `soft` | 1 | 0.8 to 1 | Most of the time software can save on a task it helps with |
| `grow` | 2.3% | 1 to 4% | Most that training as usual grows |
| `push` | 4% | 3 to 6.1% | Most that training grows with the fix |
| `enter` | 10% | 5 to 20% | Growth a year in jobs without long training |
| `open` | 3% | 2 to 5% | Missing work a service can bear |
| `first` | 4 | 2 to 8 | How much sooner robots come where they are sent first |
| `place` | $30,000 | 15,000 to 50,000 | Cost of a training place a year |
| `care80` | 0.55 | 0.4 to 0.7 | Share of care for people over 80 today |
| `spill` | 1 | 0 to 1 | Whether the short-week gain counts for work without people |

`tools` matters most. At 0.6 our own count needs 56% more hours than the engine in 2061, and that count never fits before 2080. At 1.4 it needs 1% more. No single one of the twelve brings schools below the line without more training.

## 8. Known weaknesses

1. **No pay.** Missing teachers would raise teachers' pay. People with a degree would come back, others would stay longer. The gap would be smaller and cost more. This is the largest thing left out.
2. **2025 counts as fully staffed.** Schools and hospitals already have open posts. Those are not in here.
3. **One `k` for all jobs.** When the totals are set equal, nursing shrinks as much as banking. That flatters hospitals and schools. Our own count (`count: 'jobs'`) does not do this.
4. **Jobs stay what they are.** No new jobs appear. Nurses cannot take over work from doctors, or assistants from teachers.
5. **Handovers.** Two people who share one bed or one class have to talk to each other. That time is not counted for each job.
6. **Pupils' school hours stay the same.** So does the size of classes, except for better tools at the old speed.
7. **Who comes from where** is a balance of people, not a record of moves. We do not know whether a shop worker wants to be a carer.
8. **The three kinds of work** are sorted by us. O*NET asks people what matters in their job, not how long it takes.
9. **Unpaid care** is not here. If families do more of it in their free time, fewer carers are needed.
10. **No migration.** About one in six new nurses in 2024 was trained abroad (NCSBN).
11. It is a tool for thinking. For one single job it is a story with numbers, not a forecast.
