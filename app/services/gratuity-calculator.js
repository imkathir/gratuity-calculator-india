import Service from '@ember/service';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import {
  MODES,
  STATUTORY_CEILING,
  computeGratuity,
  computeTax,
  computeEligibility,
  projectGratuity,
  formatINR,
  formatCompactINR,
  formatTenure,
} from 'gratuity-calculator/utils/gratuity';

export const DEFAULTS = Object.freeze({
  salary: 60000,
  years: 6,
  months: 0,
  mode: MODES.ACT,
  isGovernment: false,
  waiveFiveYearRule: false,
  priorClaimed: 0,
  customNumerator: 15,
  customDenominator: 30,
  exactTenure: false,
});

const SALARY_MIN = 5000;
const SALARY_MAX = 1000000;

const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
const toNumber = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};
const toBool = (v) => v === true || v === 'true' || v === '1';

/**
 * Single source of truth for the calculator. Holds @tracked inputs and exposes
 * pure reactive getters (delegating all math to app/utils/gratuity.js), plus
 * ?query-param hydration and shareable-URL sync — no backend involved.
 */
export default class GratuityCalculatorService extends Service {
  /* ------------------------------ tracked state ----------------------------- */

  @tracked salary = DEFAULTS.salary;
  @tracked years = DEFAULTS.years;
  @tracked months = DEFAULTS.months;
  @tracked mode = DEFAULTS.mode;
  @tracked isGovernment = DEFAULTS.isGovernment;
  @tracked waiveFiveYearRule = DEFAULTS.waiveFiveYearRule;
  @tracked priorClaimed = DEFAULTS.priorClaimed;
  @tracked customNumerator = DEFAULTS.customNumerator;
  @tracked customDenominator = DEFAULTS.customDenominator;
  @tracked exactTenure = DEFAULTS.exactTenure;

  /* --------------------------- pure reactive getters ------------------------ */

  get inputs() {
    return {
      salary: this.salary,
      years: this.years,
      months: this.months,
      mode: this.mode,
      customNumerator: this.customNumerator,
      customDenominator: this.customDenominator,
      exactTenure: this.exactTenure,
    };
  }

  get gratuity() {
    return computeGratuity(this.inputs);
  }

  get tax() {
    return computeTax({
      amount: this.gratuity.amount,
      isGovernment: this.isGovernment,
      priorClaimed: this.priorClaimed,
    });
  }

  get eligibility() {
    return computeEligibility({
      years: this.years,
      months: this.months,
      waived: this.waiveFiveYearRule,
      countedYears: this.gratuity.countedYears,
    });
  }

  get projection() {
    return projectGratuity({
      ...this.inputs,
      isGovernment: this.isGovernment,
      priorClaimed: this.priorClaimed,
    });
  }

  get totalGratuity() {
    return this.gratuity.amount;
  }

  get ruleLabel() {
    switch (this.mode) {
      case MODES.ACT:
        return 'Covered under Payment of Gratuity Act, 1972 (15/26)';
      case MODES.NON_ACT:
        return 'Not covered under the Act (15/30)';
      case MODES.CUSTOM:
        return `Custom rule (${this.customNumerator}/${this.customDenominator})`;
      default:
        return 'Custom rule';
    }
  }

  get countedYearsLabel() {
    const { countedYears } = this.gratuity;
    return this.mode === MODES.CUSTOM && this.exactTenure
      ? `${countedYears.toFixed(2)} years (exact pro-rata)`
      : `${countedYears} ${countedYears === 1 ? 'year' : 'years'}`;
  }

  get countingNote() {
    switch (this.mode) {
      case MODES.ACT:
        return '15/26 — fractions over 6 months round up to the next full year';
      case MODES.NON_ACT:
        return '15/30 — completed full years only, partial months ignored';
      case MODES.CUSTOM:
        return this.exactTenure
          ? `Exact pro-rata — years + months/12 at ${this.customNumerator}/${this.customDenominator}`
          : `Completed full years at ${this.customNumerator}/${this.customDenominator}`;
      default:
        return '';
    }
  }

  get formulaLabel() {
    const { numerator, denominator, countedYears } = this.gratuity;
    return `${formatINR(this.salary)} × ${numerator}/${denominator} × ${countedYears}`;
  }

  /* ------------------------------- mutations -------------------------------- */

  @action
  setFields(fields = {}) {
    this.applyFields(fields);
    this.queueUrlSync();
  }

  applyFields(fields = {}) {
    if (fields.salary !== undefined) {
      this.salary = clamp(
        toNumber(fields.salary) ?? DEFAULTS.salary,
        SALARY_MIN,
        SALARY_MAX,
      );
    }
    if (fields.years !== undefined) {
      this.years = clamp(
        Math.round(toNumber(fields.years) ?? DEFAULTS.years),
        0,
        40,
      );
    }
    if (fields.months !== undefined) {
      this.months = clamp(
        Math.round(toNumber(fields.months) ?? DEFAULTS.months),
        0,
        11,
      );
    }
    if (
      fields.mode !== undefined &&
      Object.values(MODES).includes(fields.mode)
    ) {
      this.mode = fields.mode;
    }
    if (fields.isGovernment !== undefined) {
      this.isGovernment = Boolean(fields.isGovernment);
    }
    if (fields.waiveFiveYearRule !== undefined) {
      this.waiveFiveYearRule = Boolean(fields.waiveFiveYearRule);
    }
    if (fields.priorClaimed !== undefined) {
      this.priorClaimed = clamp(
        Math.round(toNumber(fields.priorClaimed) ?? 0),
        0,
        STATUTORY_CEILING,
      );
    }
    if (fields.customNumerator !== undefined) {
      this.customNumerator = clamp(
        Math.round(
          toNumber(fields.customNumerator) ?? DEFAULTS.customNumerator,
        ),
        1,
        60,
      );
    }
    if (fields.customDenominator !== undefined) {
      this.customDenominator = clamp(
        Math.round(
          toNumber(fields.customDenominator) ?? DEFAULTS.customDenominator,
        ),
        1,
        60,
      );
    }
    if (fields.exactTenure !== undefined) {
      this.exactTenure = Boolean(fields.exactTenure);
    }
  }

  @action
  reset() {
    this.applyFields({ ...DEFAULTS });
    this.syncUrlNow();
  }

  /* --------------------------- query-param hydration ------------------------ */

  /** Called by routes/application.js on boot: ?salary&years&months&mode&gov&waive&prior&num&den&exact */
  hydrateFromParams(params = {}) {
    const fields = {};
    if (params.salary != null && params.salary !== '')
      fields.salary = params.salary;
    if (params.years != null && params.years !== '')
      fields.years = params.years;
    if (params.months != null && params.months !== '')
      fields.months = params.months;
    if (params.mode != null && params.mode !== '')
      fields.mode = String(params.mode);
    if (params.gov != null) fields.isGovernment = toBool(params.gov);
    if (params.waive != null) fields.waiveFiveYearRule = toBool(params.waive);
    if (params.prior != null && params.prior !== '')
      fields.priorClaimed = params.prior;
    if (params.num != null && params.num !== '')
      fields.customNumerator = params.num;
    if (params.den != null && params.den !== '')
      fields.customDenominator = params.den;
    if (params.exact != null) fields.exactTenure = toBool(params.exact);
    this.applyFields(fields);
  }

  /** Keeps the URL in sync (debounced) so any state can be bookmarked / shared. */
  queueUrlSync() {
    clearTimeout(this._urlTimer);
    this._urlTimer = setTimeout(() => this.syncUrlNow(), 400);
  }

  syncUrlNow() {
    if (typeof window === 'undefined' || typeof history === 'undefined') return;
    try {
      const p = new URLSearchParams();
      if (this.salary !== DEFAULTS.salary) p.set('salary', String(this.salary));
      if (this.years !== DEFAULTS.years) p.set('years', String(this.years));
      if (this.months !== DEFAULTS.months) p.set('months', String(this.months));
      if (this.mode !== DEFAULTS.mode) p.set('mode', String(this.mode));
      if (this.isGovernment) p.set('gov', 'true');
      if (this.waiveFiveYearRule) p.set('waive', 'true');
      if (this.priorClaimed !== DEFAULTS.priorClaimed)
        p.set('prior', String(this.priorClaimed));
      if (this.mode === MODES.CUSTOM) {
        if (this.customNumerator !== DEFAULTS.customNumerator)
          p.set('num', String(this.customNumerator));
        if (this.customDenominator !== DEFAULTS.customDenominator)
          p.set('den', String(this.customDenominator));
        if (this.exactTenure) p.set('exact', 'true');
      }
      const qs = p.toString();
      window.history.replaceState(
        null,
        '',
        `${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash}`,
      );
    } catch {
      /* sandboxed iframes may disallow history writes — URL sync silently skipped */
    }
  }

  /* ---------------------------- copyable breakdown -------------------------- */

  get breakdownText() {
    const g = this.gratuity;
    const t = this.tax;
    const e = this.eligibility;
    const lines = [
      'INDIA GRATUITY CALCULATOR — BREAKDOWN',
      '=====================================',
      `Rule: ${this.ruleLabel}`,
      `Monthly Basic + DA: ${formatINR(this.salary)} (${formatCompactINR(this.salary)})`,
      `Service: ${formatTenure(this.years, this.months)} → counted as ${this.countedYearsLabel}`,
      `Formula: ${this.formulaLabel}`,
      '',
      `Total Gratuity Payable: ${formatINR(g.amount)} (${formatCompactINR(g.amount)})`,
      `Tax-Exempt u/s 10(10): ${formatINR(t.exempt)}`,
      `Taxable Gratuity: ${formatINR(t.taxable)}`,
    ];
    if (t.fullyExempt) {
      lines.push(
        'Note: Government employee — 100% exempt u/s 10(10)(i); payout ceiling ₹25,00,000 (Central Govt).',
      );
    } else {
      const used = t.claimed + t.exempt;
      lines.push(
        `Lifetime exempt limit used: ${formatINR(used)} of ₹20,00,000 (${((used / STATUTORY_CEILING) * 100).toFixed(1)}%)`,
      );
    }
    lines.push(
      `Eligibility: ${
        e.eligible
          ? e.waived
            ? 'Eligible (5-year rule waived)'
            : 'Eligible — 5-year continuous service met'
          : `Not eligible — ${e.remainingLabel} remaining`
      }`,
      '',
      'Computed 100% client-side. Estimates only — not legal or tax advice.',
    );
    return lines.join('\n');
  }
}
