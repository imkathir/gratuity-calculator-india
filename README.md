# Gratuity Calculator India

> **Live:** [imkathir.github.io/gratuity-calculator-india](https://imkathir.github.io/gratuity-calculator-india/) · also embedded at [imkathir.github.io/Mysite/gratuity-calculator-india](https://imkathir.github.io/Mysite/gratuity-calculator-india/)

A complete, **100% client-only** gratuity calculator for Indian employees — no backend, no
database, no external API calls. Built with **Ember 7 (Octane/Polaris)** on **Vite + Embroider**,
using Glimmer components, `@tracked` reactivity and `<template>` `.gjs` single-file components.

```bash
npm install
npm start          # dev server → http://localhost:4200
npm run build      # production build (dist/)
npm test           # QUnit suite (vite build --mode development + testem)
npm run lint       # eslint + ember-template-lint + stylelint + prettier
```

## Calculation rules

| Mode                                                          | Formula                                           | Tenure counting                                                                                                      |
| ------------------------------------------------------------- | ------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| **Covered under the Payment of Gratuity Act, 1972** (`15/26`) | `(Basic + DA) × 15/26 × years`                    | Fraction of a year **> 6 months rounds up** (6y 7m → 7), ≤ 6 months rounds down (6y 6m → 6)                          |
| **Not covered under the Act** (`15/30`)                       | `(Avg last 10 months Basic + DA) × 15/30 × years` | Completed **full years only** — partial months ignored                                                               |
| **Custom / International**                                    | `(Basic + DA) × n/d × years`                      | Toggle: exact pro-rata (`years + months/12`) or completed years. Presets: **21/30 UAE**, **30/30 full month**, 15/26 |

## Eligibility & tax (Section 10(10), Income-tax Act)

- **5-year continuous-service rule** with status badge — _Eligible_ vs
  _Not eligible — X years Y months remaining_ — while still showing the projected accrual.
- **Waiver toggle** for death / disablement / 4Y-240D / fixed-term ≥ 1 year cases.
- **Private / PSU**: exempt up to the **₹20,00,000 lifetime ceiling**; expandable
  _"Prior gratuity exemption claimed in career"_ input reduces the remaining limit; the excess is
  shown as **Taxable Gratuity**.
- **Central / State Government**: **100% tax-exempt**, with a note on the ₹25,00,000
  Central Government payout ceiling.

## Features

- Synchronized range-slider ⇄ formatted number input for salary (₹5,000–₹10,00,000) with
  ₹30k / ₹60k / ₹1L / ₹2L preset chips.
- Years (0–40) and months (0–11) sliders + steppers showing actual tenure and effective
  counted years under the active rule.
- Hero result card: total payable, exempt vs taxable split, SVG utilisation bar for the ₹20L
  lifetime limit, **Copy Breakdown** (plain-text, transient "Copied!" badge), **Reset**, and
  **URL query-param sync** for bookmarking/sharing.
- Tenure projection (5/10/15/20/25/30 years) as a minimalist table plus a pure-SVG bar chart;
  the first milestone crossing the tax-free cap is highlighted in amber.

## Shareable URL parameters

`?salary=…&years=…&months=…&mode=act|non-act|custom&gov=true&waive=true&prior=…&num=…&den=…&exact=true`

The service debounces edits and writes them to the URL via `history.replaceState`; on boot the
application route hydrates the calculator from the params. Everything stays on the client.

## Project structure

```
app/
├── components/
│   ├── mode-selector.gjs          # 15/26 · 15/30 · custom cards + ratio presets
│   ├── salary-input.gjs           # slider ⇄ formatted input + preset chips
│   ├── tenure-selector.gjs        # years/months sliders + steppers
│   ├── rules-panel.gjs            # employee type, 5-year waiver, prior-claim toggle
│   ├── result-summary-card.gjs    # hero, split, limit bar, copy/reset
│   └── tenure-projection-table.gjs# SVG chart + milestone table
├── services/gratuity-calculator.js# @tracked state + pure reactive getters + URL sync
├── utils/gratuity.js              # pure, dependency-free domain model (no Ember imports)
├── routes/application.js          # query-param declaration + hydration
├── controllers/application.js     # QP mirrors (untyped pass-through)
├── templates/application.gjs      # 2-column responsive dashboard shell
└── styles/app.css                 # dependency-free design system
tests/unit/utils/gratuity-test.js   # 10 QUnit unit tests
```

## Test coverage (`tests/unit/utils/gratuity-test.js`)

- `15/26` **> 6-month rounding edge case** (6y 7m → 7, 6y 6m → 6)
- `15/30` **floor rounding** — partial months ignored
- **₹20L tax cap** — exempt/taxable split, prior-claim reduction, clamped over-claims
- **Government 100% exemption**
- Custom ratios (21/30 UAE, 30/30), exact pro-rata tenure
- Eligibility (counted tenure, remaining label, waiver)
- Projection cap-crossing flagging
- `en-IN` currency formatting (₹12,50,000 / ₹12.50 Lakhs / ₹2.50 Crores)

## Design notes

White canvas (`#ffffff`), slate borders (`#e2e8f0`), soft surfaces (`#f8fafc`), high-contrast
ink (`#0f172a` / `#475569`), emerald (`#059669`) for exempt/eligible states and amber (`#d97706`)
for taxable excess. All charting is hand-rolled HTML/SVG bound to `@tracked` getters — zero
chart libraries. Estimates only; not legal or tax advice.
