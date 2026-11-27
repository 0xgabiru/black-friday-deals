# TRUE FRIDAY — Real Black Friday deals, checked today

[![Black Friday deal finder](https://make.fun/badge/black-friday-deal-finder-01.svg)](https://make.fun/bounty/black-friday-deal-finder-01)
[![Rank](https://make.fun/badge/black-friday-deal-finder-01/0xgabiru/black-friday-deals/rank.svg)](https://make.fun/bounty/black-friday-deal-finder-01)
[![Reward](https://make.fun/badge/black-friday-deal-finder-01/0xgabiru/black-friday-deals/reward.svg)](https://make.fun/bounty/black-friday-deal-finder-01)

A Black Friday deal finder for the [make.fun bounty](https://make.fun/bounty/black-friday-deal-finder-01): 30 deals, every price read on 27 Nov 2026 at the store named on the card, or in a deals source that names that store. Each deal carries an honest verdict — ALL-TIME LOW, STRONG DEAL, FAIR DEAL, or SKIP — plus its check time, its source, and the evidence behind the verdict.

## What it does

- Search, sort (best deal first, biggest % off, biggest $ saved, lowest price), and filters by category, store, and discount, with a "Real deals only" toggle that hides the skips.
- Every card shows the product, store, sale price, usual price, discount, dollars saved, verdict, check time, source, evidence, and a link to the store.
- Deal pages (`#/deal/<id>`) add the price history and a cross-store comparison where the same product was verified at two stores.
- Three SKIP cards stay on the board on purpose: a routine discount and a list-price item are labelled as not-a-deal, so the verdicts mean something.

## Run it

```sh
node serve.ts        # app/ on http://localhost:8080
```

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `app/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored make.fun library (`vendor/makefun-frontend.ts`, the kit's copy, unchanged). Screenshots are real renders of this site, taken with `node shots.mjs` while `serve.ts` runs.

## Files

- `app/index.html` — page shell: masthead, controls, footer with the method.
- `app/style.css` — all styling, system fonts only.
- `app/deals.js` — the 30 deals, checked 27 Nov 2026.
- `app/verdict.js` — discount, savings, verdict labels, check-time formatting.
- `app/render.js` — grid, cards, detail pages, search, sort, filters, hash routes, screenshot staging.
- `app/main.js` — bootstrap.
- `main.ts` — the hand-in program.
- `serve.ts` — a tiny static server for local checks.
- `shots.json`, `shots.mjs` — the four screenshot views and the runner.
