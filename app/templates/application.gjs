import { pageTitle } from 'ember-page-title';

import ModeSelector from '../components/mode-selector.gjs';
import SalaryInput from '../components/salary-input.gjs';
import TenureSelector from '../components/tenure-selector.gjs';
import RulesPanel from '../components/rules-panel.gjs';
import ResultSummaryCard from '../components/result-summary-card.gjs';
import TenureProjectionTable from '../components/tenure-projection-table.gjs';

<template>
  {{pageTitle "Gratuity Calculator India (2026) – 15/26 & 15/30 Tax Exemption"}}

  <div class="shell">
    <header class="masthead">
      <div class="masthead-row">
        <div>
          <h1>
            Gratuity Calculator India
            <span class="h1-year">(2026)</span>
            <span class="h1-tail">– 15/26 &amp; 15/30 Tax Exemption</span>
          </h1>
          <p class="tagline">
            Payment of Gratuity Act, 1972 · Section 10(10) tax treatment · 15/26
            · 15/30 · custom rules
          </p>
        </div>
        <span class="badge badge-neutral">100% client-side — no data leaves your
          browser</span>
      </div>
    </header>

    <main class="grid">
      <div class="col">
        <ModeSelector />
        <SalaryInput />
        <TenureSelector />
        <RulesPanel />
      </div>
      <div class="col">
        <ResultSummaryCard />
        <TenureProjectionTable />
      </div>
    </main>

    <footer class="foot">
      <p>
        Estimates for guidance only — not legal or tax advice. Tax-free gratuity
        is the least of the actual payout, the statutory formula and the
        ₹20,00,000 lifetime ceiling; this tool applies the formula vs. ceiling
        approach. Refer to the Payment of Gratuity Act, 1972 and Section 10(10)
        of the Income-tax Act.
      </p>
    </footer>
  </div>
</template>
