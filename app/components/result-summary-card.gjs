import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { service } from '@ember/service';
import { on } from '@ember/modifier';
import {
  formatINR,
  formatCompactINR,
  STATUTORY_CEILING,
} from 'gratuity-calculator/utils/gratuity';

const BAR_SCALE = 300; // SVG units for the utilisation bar

export default class ResultSummaryCard extends Component {
  @service('gratuity-calculator') calculator;

  @tracked copied = false;
  @tracked copyFailed = false;
  _badgeTimer;

  get eligible() {
    return this.calculator.eligibility.eligible;
  }

  get waived() {
    return this.calculator.eligibility.waived;
  }

  get remainingLabel() {
    return this.calculator.eligibility.remainingLabel;
  }

  /* limit-utilisation bar geometry (SVG viewBox 0 0 300 10) */
  get priorWidth() {
    return Math.round(
      (this.calculator.tax.claimed / STATUTORY_CEILING) * BAR_SCALE,
    );
  }

  get exemptWidth() {
    return Math.round(
      (this.calculator.tax.exempt / STATUTORY_CEILING) * BAR_SCALE,
    );
  }

  get exemptX() {
    return this.priorWidth;
  }

  get usedPercentLabel() {
    const used = this.calculator.tax.claimed + this.calculator.tax.exempt;
    return `${((used / STATUTORY_CEILING) * 100).toFixed(1)}% used`;
  }

  get remainingAfterLabel() {
    const { remainingLimit, exempt } = this.calculator.tax;
    return formatINR(Math.max(0, remainingLimit - exempt));
  }

  @action
  async copyBreakdown() {
    const text = this.calculator.breakdownText;
    let ok = false;
    try {
      await navigator.clipboard.writeText(text);
      ok = true;
    } catch {
      ok = this.legacyCopy(text);
    }
    clearTimeout(this._badgeTimer);
    if (ok) {
      this.copied = true;
      this.copyFailed = false;
      this._badgeTimer = setTimeout(() => {
        this.copied = false;
      }, 1600);
    } else {
      this.copyFailed = true;
      this._badgeTimer = setTimeout(() => {
        this.copyFailed = false;
      }, 2200);
    }
  }

  legacyCopy(text) {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }

  @action
  reset() {
    this.calculator.reset();
  }

  <template>
    <section class="panel result-panel">
      <header class="panel-head">
        <h2 class="panel-title">Live Breakdown</h2>
        {{#if this.eligible}}
          <span class="badge badge-ok" role="status">
            {{#if this.waived}}Eligible · 5-year rule waived{{else}}Eligible —
              5-year rule met{{/if}}
          </span>
        {{else}}
          <span class="badge badge-warn">Not eligible —
            {{this.remainingLabel}}
            remaining</span>
        {{/if}}
      </header>

      <div class="hero">
        <span class="hero-label">Total Gratuity Payable</span>
        <span class="hero-amount">{{formatINR
            this.calculator.totalGratuity
          }}</span>
        <span class="hero-compact">
          {{formatCompactINR this.calculator.totalGratuity}}
          ·
          {{this.calculator.formulaLabel}}
        </span>
      </div>

      {{#unless this.eligible}}
        <p class="note note-amber">
          Projected accrual shown — gratuity becomes payable after
          {{this.remainingLabel}}
          more of continuous service (or via the waived exceptions above).
        </p>
      {{/unless}}

      <div class="split">
        <div class="split-box split-exempt">
          <span class="split-label">Tax-Exempt u/s 10(10)</span>
          <span class="split-value">{{formatINR
              this.calculator.tax.exempt
            }}</span>
        </div>
        <div class="split-box split-taxable">
          <span class="split-label">Taxable Gratuity</span>
          <span class="split-value">{{formatINR
              this.calculator.tax.taxable
            }}</span>
        </div>
      </div>

      {{#if this.calculator.isGovernment}}
        <div class="limit-strip">
          <div class="limit-caption">
            <span>Government employee — 100% tax-exempt</span>
            <span class="muted">payout ceiling ₹25,00,000</span>
          </div>
        </div>
      {{else}}
        <div class="limit-strip">
          <div class="limit-caption">
            <span>₹20,00,000 lifetime tax-free limit</span>
            <span class="muted">{{this.usedPercentLabel}}</span>
          </div>
          <svg
            class="limit-bar"
            viewBox="0 0 300 10"
            role="img"
            aria-label="Lifetime tax-free limit utilisation"
          >
            <rect
              x="0"
              y="0"
              width="300"
              height="10"
              rx="5"
              class="bar-track"
            />
            {{#if this.calculator.tax.claimed}}
              <rect
                x="0"
                y="0"
                width={{this.priorWidth}}
                height="10"
                class="bar-prior"
              />
            {{/if}}
            {{#if this.calculator.tax.exempt}}
              <rect
                x={{this.exemptX}}
                y="0"
                width={{this.exemptWidth}}
                height="10"
                class="bar-exempt"
              />
            {{/if}}
          </svg>
          <p class="limit-note">
            {{this.remainingAfterLabel}}
            of the lifetime exemption left after this payout
            {{#if this.calculator.tax.claimed}}
              ·
              {{formatINR this.calculator.tax.claimed}}
              already claimed earlier
            {{/if}}
          </p>
        </div>
      {{/if}}

      <div class="actions">
        <button
          type="button"
          class="btn btn-primary"
          {{on "click" this.copyBreakdown}}
        >
          {{#if this.copied}}Copied!{{else if this.copyFailed}}Copy failed{{else}}Copy
            Breakdown{{/if}}
        </button>
        <button
          type="button"
          class="btn btn-ghost"
          {{on "click" this.reset}}
        >Reset</button>
        <span class="share-note">Inputs auto-sync to the URL — bookmark or share
          this page</span>
      </div>
    </section>
  </template>
}
