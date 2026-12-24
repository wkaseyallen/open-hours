# Prices, interest rates and public debt

The main model counts hours, output and what people can buy. It has no prices, no central bank and no bond market. This part adds them for the United States: a small model of the kind central banks use, put around a finished run. For every other country it gives nothing, because we could not set it honestly.

Code: `engine/money.js`, with an independent Python twin in `python/money.py`. Data: `data/money.json`, made by `pipeline/money.py`. Tests: `tests/money.js` (4,872 checks) and `tests/money_compare.py` (174,107 numbers in 43 worlds, largest difference 0.0000000000002). One run takes about 0.2 to 0.7 milliseconds.

## 1. The short answer

- **The plan does not set off inflation, but it raises the risk.** Prices rise 3.1% a year at worst, in 2027, against 2.8% under today's rules. Most of that is left over from 2026. The plan adds most in 2030: 0.7 points. In 68 of 100 tries prices rise more than 5% in some year before 2048, against 50 of 100 under today's rules.
- **Rates go up first and then very far down.** The central bank's rate reaches 4.8% in 2030 (3.6% under today's rules) and falls to 1.5% by 2055. The plan takes 4% to 6% of output a year out of people's pockets and puts it into the shared fund and into paying for the debt. That much public saving means weak buying. From 2035 on the danger is a slump, not inflation: a crash like 2008 in 2047 leaves 9.3% without a job, against 8.5% under today's rules, because the rate has little room to fall.
- **Debt.** 117% of a year's output in 2047 and 109% in 2055. Under today's rules 127% and 136%. The main model says 110% for the plan in 2047. It holds the interest rate still. Here the rate goes up in the first ten years, and that costs 7 points. Interest takes 5.5% of output in 2036, more than ever since 1965 (4.5% in 1991).
- **Who buys the debt?** New bonds worth 5.9% of output have to find buyers in 2035, against 6.6% under today's rules.
- **The Federal Reserve's own model says something else about prices.** With our plan in it, prices rise up to 0.6 points a year *less* than today's rules. Section 5 says why.

## 2. The data

| What | Source |
|---|---|
| Prices (PCE), output gap, jobless rate, rates, expected prices, debt, 1965 to June 2026, by quarter | Federal Reserve Board, FRB/US data set LONGBASE, October 2026. Public domain. We read it from [PolicyEngine/us-frb-model](https://github.com/PolicyEngine/us-frb-model) |
| FRB/US, the Fed's model with 284 equations | The same place. That project checked its version against the Fed's own program: the largest difference was 0.00000003 |
| Debt in 2036: 120.2% of output. 1.5 points more on all rates: 12.9 points more debt. 0.5 points: 4.2. The ten-year rate was 5.2% on 1 October 2026 | [Congressional Budget Office, October 2026](https://www.cbo.gov/publication/62809) |
| One point more debt raises long rates by 0.02 points | Neveu and Schafer, [CBO Working Paper 2024-05](https://www.cbo.gov/system/files/2024-12/60314-DSIR-WP.pdf). Laubach (2009), [doi:10.1162/jeea.2009.7.4.858](https://doi.org/10.1162/jeea.2009.7.4.858), finds 0.03 to 0.04 |
| Banks: own money falls from 12.8 to 11.2 of every 100 at risk when the jobless rate goes to 10% | [Federal Reserve stress test, June 2026](https://www.federalreserve.gov/publications/2026-june-dodd-frank-act-stress-test-results.htm) |
| What 1% of output in spending, payments or taxes does to output | CBO (2015) and Whalen and Reichling (2015), as collected in the FRB/US copy above; Coenen and others (2012), [doi:10.1257/mac.4.1.22](https://doi.org/10.1257/mac.4.1.22) |

History starts in the page at 1965. For debt it is the Fed's count, 97.5% at the end of 2025. The model starts from the budget-year count, 99.4%, like the main model. That is the small step in the picture.

## 3. The model

One step is a quarter. All rates are percent a year. `gap` is what is bought against what can be made without strain, in percent. It starts from June 2026.

**What comes in from the main model.** How much can be made (growth of `Y`). The budget in percent of output: dividend (only the 70% that is new), free services, other programmes, the world fund, the shared fund, what goes to the debt, the income surtax, land tax and carbon price. Output per worker, for pay. The jobless rate that the main model expects.

**Demand.** `gap = f + x`

- `x(t) = 1.22·x(t−1) − 0.32·x(t−2) − 0.092·(ten-year rate, real, against neutral) − 0.096·(central bank rate, real, against neutral) + 0.3·(expected growth − growth)/4`
- `f = 0.75·(services and programmes + 0.3·world fund + 0.5·(fund + debt payment)) + c`
- `c`, what people spend out of payments less taxes `N`: 0.14 of a change at once, then 3% of the distance to `1.3·N` each quarter. `N = 1.04·dividend − surtax − 0.5·land tax − carbon`.

Half of what goes into the fund and the debt comes back as investment, as in the main model.

**Prices.** `rise = E + 0.56·(last quarter − E) + 0.27·(last year − E) + 0.014·gap + 0.147·max(gap, 0) + 0.04·(pay growth people are used to − pay growth they get)`

`E` is what people expect in the long run. It moves 5% a quarter toward real prices and 5% toward 2%. The carbon price comes on top, divided by the 68% of output that people consume. Pay growth is output per worker less the surtax. What people are used to is a slow average (95% stays each year), after Ball and Moffitt (2001), [doi:10.3386/w8421](https://doi.org/10.3386/w8421). So this term grows when weeks get shorter faster than output per hour rises, and when taxes go up.

**Central bank.** `rate = 0.85·last rate + 0.15·(neutral + prices + 0.5·(prices − 2) + gap)`, never below 0.1%. This is Taylor's rule (1993) with the slow steps of FRB/US.

**Neutral rate.** 1.2% real today. It rises by 0.5 for each point of growth and by 0.02 for each point of debt. The bank finds out slowly (5% a quarter) when the neutral rate is somewhere else.

**Ten-year rate.** `0.32·rate + 0.68·(long-run rate) + 1 + a premium`. It starts at 5.2% in the last quarter of 2026.

**Money that leaves.** Owners want the surtax back: 20% of the lost return (5.5% before tax) is added to the ten-year rate and to what firms have to earn. Less gets built. By 2055 output is 0.6% lower than the main model says.

**Debt.** `debt = last debt·(1 + interest)/(1 + growth + prices) + deficit`. The deficit without interest is 1.85% of output as in the main model, less what the plan pays, and 0.5 points higher for each point of negative gap. Old debt takes on new rates at 8% a quarter, set so that CBO's 12.9 points come out.

**Jobless rate.** `u = 0.55·u(last) − 0.27·gap`, around the rate of the main model. The jobs dial lowers that by 0.8 points. We believe half of it.

**Banks.** Own money falls when people lose their jobs and when the ten-year rate jumps. Below 10 of every 100 at risk banks lend less. No scenario on the page gets there.

## 4. Where the numbers come from

**Least squares on American history** (standard error in brackets):

| | 1965 to 2026 | 1965 to 1984 | 1985 to 2026 |
|---|---|---|---|
| Prices and the gap, one slope | 0.060 (0.024) | 0.229 (0.054) | −0.022 (0.024) |
| Prices and the gap when it is above zero, on top | 0.147 (0.048) | | |
| Pay people are used to | −0.018 (0.065) | | |
| Oil price, 1% more | | 0.021 (0.002) | 0.014 (0.001) |

- Since 1985 a hot economy has hardly moved prices in this data. We use the sixty years and not the last forty. That makes our prices react more than most models of today. A steeper line above zero is what Benigno and Eggertsson (2023), [doi:10.3386/w31197](https://doi.org/10.3386/w31197), find after 2020. Hazell and others (2022), [doi:10.1093/qje/qjac010](https://doi.org/10.1093/qje/qjac010), find a flat one.
- **Pay wishes cannot be seen in the data.** Up to 2019 the estimate is 0.045 (0.072), to 2026 it is −0.018 (0.065). We use 0.04 because no country has cut its hours this fast, and test 0.2.
- Long-run expectations: before 1985 they moved 5% a quarter toward real prices. Since 1999 it is 1.6%, with a pull of 20% toward 2%. We use 5% and 5%, like FRB/US. That is more careful than the last 25 years.

**Fitted to FRB/US** (ten numbers of the demand side and the ten-year rate). We gave FRB/US five shocks and our plan, and looked for the numbers that make our model answer alike. Largest difference of the gap in seven years:

| Shock | Output gap at worst or best, ours | FRB/US | Largest difference |
|---|---|---|---|
| Rate up 1 point | −0.50 | −0.49 | 0.09 |
| Payments, 1% of output for two years | 0.30 | 0.40 | 0.10 |
| Income tax, 1% of output for two years | −0.29 | −0.32 | 0.05 |
| Ten-year rate up 1 point for two years | −0.51 | −0.55 | 0.06 |
| Public spending, 1% of output for two years | 0.74 | 0.82 | 0.31 |

In our full model a rate 1 point higher raises the jobless rate by 0.28 points and lowers price rises by 0.04 points. FRB/US: 0.28 and 0.03. In the first year 1% of output in public spending raises output by 0.71% (FRB/US 0.74, CBO 0.45 to 1.82), payments by 0.23% (0.28 to 0.30, CBO 0.36 to 1.52), taxes lower it by 0.22% (0.22). So payments are at the low end. The range below goes to 1.8 times as much.

**Judgement, with no data behind it:**

| Name | Value | Range tried | What it is |
|---|---|---|---|
| `wr` | 0.04 | 0 to 0.2 | How hard people fight for the pay rises they are used to |
| `inv` | 0.5 | 0.2 to 0.7 | Part of fund and debt payment that comes back as investment |
| `cg` | 0.5 | 0 to 1 | Neutral rate for each point of growth |
| `v` | 0.3 | 0.2 to 1 | How late buying follows when growth changes |
| `move` | 0.2 | 0 to 0.6 | Part of the surtax that owners get back because money can leave |
| `half` | 0.5 | 0 to 1 | How much of the plan's lower jobless rate is real |
| `wl`, `ws` | 0.5, 0.3 | 0.2 to 0.8 for `wl` | Land tax against income tax in what people spend. World fund money that comes back as orders |
| `mult` | 1 | 0.8 to 1.8 | All budget effects on buying |

Which matter most: with `wr` at 0.2 prices rise 4.4% in 2031 and the bank goes to 6.2%. With `mult` at 1.8 it is 3.5% and 5.8%, and later the rate hits zero. With `v` at 1 it is 3.4%. The others move the worst year by 0.1 points or less. Debt in 2055 lies between 97% and 119% for any one of them.

## 5. The plan inside the Federal Reserve's model

We put the plan into FRB/US as differences from today's rules, 2027 to 2046: shorter weeks, fewer people at work, know-how so that output is the same as in the main model, taxes, the dividend and public spending. The bank learns where the neutral rate is, the Fed's own switch for long runs.

| Against today's rules | 2027 | 2030 | 2033 | 2037 | 2042 | 2046 |
|---|---|---|---|---|---|---|
| Output gap, FRB/US | 0.2 | −0.1 | −0.3 | −1.5 | −1.2 | −1.6 |
| Output gap, ours | 0.4 | 0.5 | −0.6 | −1.4 | −1.1 | −0.6 |
| Prices, FRB/US | 0.0 | −0.3 | −0.3 | −0.5 | −0.5 | −0.6 |
| Prices, ours | 0.3 | 0.7 | 0.5 | 0.2 | 0.0 | −0.1 |
| Central bank rate, FRB/US | 0.0 | −0.1 | −0.6 | −2.2 | −3.1 | −3.1 |
| Central bank rate, ours | 0.1 | 1.2 | 0.8 | −0.2 | −1.6 | −2.1 |

Both see weak buying and much lower rates after 2035. (The demand side was fitted to this path too, so that part is no independent proof.) They differ on prices, for four reasons: in FRB/US pay is set by the hour, so more output per hour in a short week makes things cheaper. We let people look at their pay for the week. We count the carbon price. We let the fund's money come back as investment. And our prices react more to a hot economy. If FRB/US is right, the plan lowers inflation. If the bank does not learn, the gap in FRB/US stays at −2% from 2039 on.

## 6. Shocks

Each shock is what happened then and our own equations cannot explain, quarter by quarter, on demand, prices, energy and the budget. So the size is real history. We did not shrink the oil shock, although the country uses less oil for each dollar today. It is on the dark side.

The worst of the 15 years after the start:

| Starts in 2030 | Worst year for prices, plan | Today's rules | Most without a job, plan | Today's rules | Size |
|---|---|---|---|---|---|
| Oil shock | 7.8% | 7.1% | 6.6% | 6.9% | October 1973 to March 1975 |
| Banking crash | 3.1% | 3.3% | 8.5% | 9.0% | 2008 to 2010, budget to 2012 |
| Pandemic | 3.0% | 2.9% | 6.2% | 6.9% | 2020 to June 2021 |
| Price wave | 7.0% | 6.4% | 5.7% | 5.6% | 2021 to June 2023 |
| Bond buyers want 2 points more | 3.0% | 2.4% | 4.9% | 4.9% | For six years. The premium rose 3.7 points from 1979 to 1982 |
| Money leaves the country | 3.9% | 3.9% | 5.8% | 5.7% | The dollar falls 34%, as from 1985 to 1988. That buyers also want 1 point more is judgement |
| The central bank gives in | 4.1% | 4.4% | 4.0% | 4.5% | 15 years, 3.4 points below its rule, as from 1965 to 1979, and nobody trusts the 2% any more |

When the bank gives in, debt in 2047 is 89% and not 117%: savers pay it through higher prices. Alone it does not bring back the 1970s. That took the oil shocks as well.

## 7. Repairs

| Each alone | Worst year | Highest rate | Debt in 2047 | Tries in 100 with a year above 5% |
|---|---|---|---|---|
| The plan as it is | 3.1% | 4.8% | 117% | 68 |
| A pay deal | 3.0% | 4.6% | 116% | 56 |
| Start slower | 2.9% | 4.2% | 125% | 57 |
| Tax first, pay later | 3.1% | 4.4% | 96% | 61 |
| Buffer fund | 3.1% | 4.8% | 125% | 64 |
| Central bank acts early | 3.1% | 5.0% | 121% | 52 |

- **What works:** a bank that reacts twice as hard to prices, and a pay deal, make bad years rarer. A dividend that starts two years after the taxes takes 21 points off the debt. It costs each person about $10,000 of dividend by 2047.
- **What works badly:** the buffer fund. It hardly helps prices and makes the debt higher.
- Starting slower takes $26,000 of dividend from each person by 2047 and raises the debt, because the taxes come later too. The work week follows its own path here, so the date is not worked out again.
- The size of the pay deal (it takes away three quarters of the push from pay) is our judgement. The Netherlands made such a deal in 1982. We have no numbers from it in the model.

## 8. Tests

**Sixty years of history.** We started the model in every quarter from 1966 with the numbers of that quarter, let it run without any news, and looked back. Average miss, against "nothing changes":

| | One year ahead, ours | No change | Three years ahead, ours | No change |
|---|---|---|---|---|
| Prices, % a year | **0.97** | 1.11 | **1.46** | 1.76 |
| Central bank rate | **1.37** | 1.48 | **2.55** | 2.78 |
| Ten-year rate | **0.76** | 0.82 | 1.43 | **1.33** |
| Jobless rate | **0.78** | 0.87 | **1.39** | 1.77 |
| Debt, % of output | 2.43 | **2.34** | 7.20 | **6.04** |

**It is less good than this looks:**

- The Fed's gap was drawn with hindsight. Measured only with what was known (the jobless rate against its last ten years), prices miss by 1.18 one year ahead, worse than no change, and by 1.62 in the third year, better.
- The numbers in the price equation were estimated on the same years.
- From 1985 to 2019 the rates miss by more than "no change": 2.68 against 2.00 for the central bank three years ahead, 1.49 against 0.94 for the ten-year rate. The model brings rates back up too soon.
- Debt fails after 2020: the model lets the huge deficits of the pandemic go on.
- The worst misses for prices one year ahead: 1974 (5.0 points), 2022 and 2021 (3.9), 1980 (3.9), 1975 (3.3), 2009 (3.3). All of them shocks. It cannot see one coming.

**The range.** The pale band holds 8 in 10 of 240 tries. Each draws the assumptions of section 4 and takes real luck in blocks of two years from what our equations missed between 1985 and 2026. In history the truth for prices lay inside such a band 75 times in 100 one year ahead and 79 in the third year (since 1985, the years the luck comes from). For 2030 it runs from 2.4% to 5.8% a year with the plan and from 1.3% to 4.4% under today's rules. The middle of the tries is 3.8%, higher than our central 3.0%, because most things we do not know push prices up.

**Official forecasts.** Under today's rules debt is 117% of output in 2036. CBO says 120.2%. If every rate is 1.5 points higher it is 11.5 points more, and 3.7 for half a point (CBO 12.9 and 4.2).

## 9. The best arguments against it

1. **Nothing goes back into the main model.** Dearer loans in the 2030s mean less building, and cheap loans after 2045 mean more. The year 2061 is not worked out again. This is the largest thing left out.
2. **No country has cut its hours in half.** What people then do with pay, prices and savings is outside all the data.
3. **The demand side is a copy of FRB/US.** Where that is wrong, so are we. FRB/US has small effects of payments on spending. Other models have larger ones.
4. **Beyond 2046 it is a guess.** That a surplus this large pushes the rate down by 3 points for decades is what FRB/US says for twenty years. We let it go on. A government would more likely cut taxes.
5. **There is no point at which buyers walk away.** Rates climb slowly with debt, and past 250% of output the effect stops growing, to keep the sums finite. Real bond markets break.
6. **One gap, one price.** Rents, food and care do not move apart. Section 4 of `docs/WORK.md` shows that teachers would be missing. Their pay would rise, and that is not in here.
7. **The rest of the world stands still**, and the dollar moves only in one scenario.
8. **Banks are two lines.** They have no runs, no single weak bank and no property prices.
9. The budget rule of the main model aims at a steady debt with a real rate of 1.8%. At the higher rates here it falls short by 7 points in 2047. A real treasury would notice.
10. No economist has checked this part yet.

## 10. Use it

```js
const E = require('./engine/engine.js'), M = require('./engine/money.js'), core = require('./data/core2025.json');
const run = E.run(core, E.PLANS.open.L, {}), r = M.run(run, 'USA', { shock: { id: 'oil', year: 2030 }, fix: { pact: 1 } });
r.peak; r.debt[22]; M.say(r).prices.text;           // yearly arrays start in 2025
```

`node tests/money.js` and `python tests/money_compare.py` check it. To make the data again: `git clone https://github.com/PolicyEngine/us-frb-model` and `python pipeline/money.py PATH`. It takes about 20 seconds and also writes the numbers into `engine/money.js`.
