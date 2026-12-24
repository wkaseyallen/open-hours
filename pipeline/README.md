# How the data files were made

Run from the main folder, in this order. Downloads go to `/tmp/d`.

| Script | Makes |
|---|---|
| `load.py`, `calib.py`, `kappa.py` | Shared readers, fitting rules, closing speeds (`kappa.csv`) |
| `build_core.py` | `core2025.json`, `core2005.json`, `actual.json` |
| `build_metrics.py`, `build_history.py` | `metrics.json`, `history.json` |
| `fetch_sectors.py`, `build_sectors.py` | `sectors.json` |
| `world_shapes.js`, `world_map.py` | `world.json`, the dot map |
| `settings.js` | `settings.json`, so that the Python engine uses the same dials, assumptions and plans |
| `imf_weo_oct2026.txt` | The IMF's growth forecasts, World Economic Outlook, October 2026, typed in by country |
| `learn_growth.py`, `history_test.py`, `calibrate.js` | The growth rule and its test, `growth_test.json` (needs the Penn World Table 10 and the World Bank series) |
| `pace.py` | How fast countries have cut working time, `pace.json` |
| `places_1.js`, `places_2.py` | 3,142 US counties, their homes, towns, ZIP codes and borders: `places.json`, `us.topo.json`, `world.lines.json` |
| `jobs.py` | Which jobs homes in each income group hold, `jobs.json` |
| `build_web.py` | The 71 industries and the money between them, `web.json` (BEA input-output accounts, 2023) |
| `work.py` | 833 jobs in 28 services, `work.json`, and working hours since 1870, `hours.json` |
| `earth_pictures.py` | The three pictures of the Earth in `world/img` (NASA Blue Marble, GEBCO relief) |

`build_core.py` fills missing values from the five countries closest in income within the same region. A few numbers were filled by hand after the scripts ran: the CO2 of Serbia and Montenegro in `core2025.json`, and of Serbia, Montenegro and Palestine in `core2005.json` (field `ci`). The source has no CO2 for them, and `build_core.py` writes 0. If you run it again, fill these fields again. `tests/test.js` fails if a country in `core2025.json` emits nothing.

Two small files were typed in from published tables and have no script: `states.json` (US states: output per person 2025, poverty 2023, years of life 2021 and CO2 per person 2024, from Wikipedia's tables of BEA, Census, CDC and EIA figures; the share of adults at work comes from the county file) and `us_week_long.json` (American full-time week, from Huberman and Minns, 2007).

Three data files are results, not inputs. `node build.js` makes `backtest.json`. `node tests/findings.js 300` makes `findings.json`. `node tests/ledger.js 300` makes `ledger.json`, the dated list of forecasts. Its fingerprint is worked out when the app is built. Running `ledger.js` again writes a new list, so keep the old one.
