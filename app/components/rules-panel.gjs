import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { service } from '@ember/service';
import { action } from '@ember/object';
import { on } from '@ember/modifier';
import { formatINR } from 'gratuity-calculator/utils/gratuity';

export default class RulesPanel extends Component {
  @service('gratuity-calculator') calculator;

  @tracked showPrior = false;

  get isPrivate() {
    return !this.calculator.isGovernment;
  }

  /** Auto-open when a prior claim is restored from a shared URL. */
  get priorVisible() {
    return this.showPrior || this.calculator.priorClaimed > 0;
  }

  get remainingLimitLabel() {
    return formatINR(this.calculator.tax.remainingLimit);
  }

  @action
  togglePrior() {
    this.showPrior = !this.showPrior;
  }

  @action
  setPrivate() {
    this.calculator.setFields({ isGovernment: false });
  }

  @action
  setGovernment() {
    this.calculator.setFields({ isGovernment: true });
  }

  @action
  toggleWaive(event) {
    this.calculator.setFields({ waiveFiveYearRule: event.target.checked });
  }

  @action
  setPrior(event) {
    this.calculator.setFields({ priorClaimed: event.target.value });
  }

  <template>
    <section class="panel">
      <h2 class="panel-title">Eligibility &amp; Tax Rules — Section 10(10)</h2>

      <div class="segmented" role="group" aria-label="Employee type">
        <button
          type="button"
          class="segment {{if this.isPrivate 'is-active'}}"
          aria-pressed={{this.isPrivate}}
          {{on "click" this.setPrivate}}
        >
          Private / PSU
          <span class="segment-sub">₹20,00,000 lifetime cap</span>
        </button>
        <button
          type="button"
          class="segment {{if this.calculator.isGovernment 'is-active'}}"
          aria-pressed={{this.calculator.isGovernment}}
          {{on "click" this.setGovernment}}
        >
          Government
          <span class="segment-sub">100% exempt</span>
        </button>
      </div>

      {{#if this.calculator.isGovernment}}
        <p class="note note-emerald">
          Gratuity received by Central / State Government employees is fully
          tax-exempt u/s 10(10)(i). The payout itself is capped at ₹25,00,000
          for Central Government employees.
        </p>
      {{else}}
        <p class="note">
          Tax-free up to the lifetime ceiling of ₹20,00,000 u/s
          10(10)(ii)/(iii). Any payout above the remaining exemption is taxable
          gratuity at your income-slab rates.
        </p>
      {{/if}}

      <label class="check-row">
        <input
          type="checkbox"
          checked={{this.calculator.waiveFiveYearRule}}
          {{on "change" this.toggleWaive}}
        />
        <span>
          Waive 5-year rule (Death / Disablement / 4Y-240D / Fixed-Term 1Y)
          <span class="check-hint">
            Gratuity is payable without completing 5 years on death or
            disablement, for fixed-term employees with ≥ 1 year, and courts have
            counted 4y 240d of continuous service as 5 years.
          </span>
        </span>
      </label>

      <div class="disclosure">
        {{#if this.priorVisible}}
          <div class="field-row field-row-plain">
            <label class="field-label" for="prior-claim">Prior gratuity
              exemption claimed in career</label>
            <div class="money-field">
              <span class="money-prefix">₹</span>
              <input
                id="prior-claim"
                type="number"
                min="0"
                max="2000000"
                step="10000"
                value={{this.calculator.priorClaimed}}
                {{on "change" this.setPrior}}
              />
            </div>
            <button
              type="button"
              class="link-btn"
              {{on "click" this.togglePrior}}
            >Hide</button>
          </div>
          <p class="field-hint">
            Remaining lifetime exemption:
            <strong>{{this.remainingLimitLabel}}</strong>
            of ₹20,00,000
            {{#if this.calculator.isGovernment}}<span class="muted">(applies to
                non-government cases)</span>{{/if}}
          </p>
        {{else}}
          <button
            type="button"
            class="link-btn"
            {{on "click" this.togglePrior}}
          >
            + Prior gratuity exemption claimed in career
            <span class="muted">(optional)</span>
          </button>
        {{/if}}
      </div>
    </section>
  </template>
}
