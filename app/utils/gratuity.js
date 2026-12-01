/**
 * Pure, dependency-free India Gratuity calculation utilities.
 *
 * No Ember imports — every function is a plain ESM export so the whole
 * domain model is unit-testable with QUnit (browser) or plain Node.
 *
 * Rules implemented (Section 10(10), Income-tax Act + Payment of Gratuity Act, 1972):
 * - Covered by the Act:        (Basic + DA) × 15/26 × years  (> 6 months rounds up)
 * - Not covered by the Act:    (Basic + DA) × 15/30 × completed full years
 * - Custom / international:    (Basic + DA) × numerator/denominator × tenure
 * - Lifetime tax-free ceiling: ₹20,00,000 (private / PSU), 100% exempt for Government
 */

export const MODES = {
  ACT: 'act', // Covered under Payment of Gratuity Act, 1972 → 15/26
  NON_ACT: 'non-act', // Not covered under the Act → 15/30
  CUSTOM: 'custom', // Custom / international ratio (e.g. 21/30 UAE)
};

/** Lifetime income-tax exemption ceiling u/s 10(10) — ₹20,00,000. */
export const STATUTORY_CEILING = 2000000;
/** Payout ceiling for Central Government employees — ₹25,00,000. */
export const GOVT_PAYOUT_CEILING = 2500000;
/** Minimum continuous service for eligibility — 5 years (60 months). */
export const MIN_SERVICE_MONTHS = 60;

/** Milestones rendered by the tenure projection chart. */
export const PROJECTION_MILESTONES = [5, 10, 15, 20, 25, 30];

const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

/* ------------------------------------------------------------------ */
/* Tenure rules                                                        */
/* ------------------------------------------------------------------ */

/**
 * 15/26 rule — any fraction of a year greater than 6 months rounds UP to the
 * next full year; 6 months or less rounds down. e.g. 6y 7m → 7, 6y 6m → 6.
 */
export function roundActYears(years, months) {
  const y = Math.max(0, Math.floor(years || 0));
  const m = clamp(Math.floor(months || 0), 0, 11);
  return y + (m > 6 ? 1 : 0);
}

/** 15/30 rule — completed full years only; partial months are ignored. */
export function roundNonActYears(years) {
  return Math.max(0, Math.floor(years || 0));
}

/** Exact pro-rata tenure — years + months/12. */
export function exactTenureYears(years, months) {
  const y = Math.max(0, years || 0);
  const m = clamp(Math.floor(months || 0), 0, 11);
  return y + m / 12;
}

/** Tenure counted under the selected rule. */
export function effectiveYears({
  mode = MODES.ACT,
  years = 0,
  months = 0,
  exactTenure = false,
} = {}) {
  switch (mode) {
    case MODES.ACT:
      return roundActYears(years, months);
    case MODES.NON_ACT:
      return roundNonActYears(years);
    case MODES.CUSTOM:
      return exactTenure
        ? exactTenureYears(years, months)
        : roundNonActYears(years);
    default:
      return roundActYears(years, months);
  }
}

/* ------------------------------------------------------------------ */
/* Gratuity amount                                                     */
/* ------------------------------------------------------------------ */

/** Days ratio (numerator/denominator) for each mode. */
export function gratuityRatio({
  mode = MODES.ACT,
  customNumerator = 15,
  customDenominator = 30,
} = {}) {
  switch (mode) {
    case MODES.ACT:
      return { numerator: 15, denominator: 26 };
    case MODES.NON_ACT:
      return { numerator: 15, denominator: 30 };
    case MODES.CUSTOM:
      return {
        numerator: clamp(Math.round(customNumerator || 0), 1, 60),
        denominator: clamp(Math.round(customDenominator || 1), 1, 60),
      };
    default:
      return { numerator: 15, denominator: 26 };
  }
}

/**
 * Core formula. Returns the amount (rounded to the nearest rupee) plus the
 * intermediate values (counted tenure, ratio) the UI displays.
 */
export function computeGratuity(input = {}) {
  const countedYears = effectiveYears(input);
  const { numerator, denominator } = gratuityRatio(input);
  const salary = Math.max(0, input.salary || 0);
  const raw = (salary * numerator * countedYears) / denominator;
  return { countedYears, numerator, denominator, amount: Math.round(raw) };
}

/* ------------------------------------------------------------------ */
/* Eligibility & tax                                                   */
/* ------------------------------------------------------------------ */

/**
 * 5-year continuous-service rule. Eligibility uses the *counted* tenure of the
 * selected rule (so 4y 8m already counts as 5 under the 15/26 rounding
 * convention). `waived` short-circuits for death / disablement / 4Y-240D /
 * fixed-term ≥ 1 year cases.
 */
export function computeEligibility({
  years = 0,
  months = 0,
  waived = false,
  countedYears = 0,
} = {}) {
  const totalMonths =
    Math.max(0, Math.floor(years || 0)) * 12 +
    clamp(Math.floor(months || 0), 0, 11);
  const eligible = Boolean(waived) || countedYears >= MIN_SERVICE_MONTHS / 12;
  const remainingMonths = Math.max(0, MIN_SERVICE_MONTHS - totalMonths);
  return {
    eligible,
    waived: Boolean(waived),
    remainingMonths,
    remainingLabel: formatTenure(
      Math.floor(remainingMonths / 12),
      remainingMonths % 12,
    ),
  };
}

/**
 * Section 10(10) tax treatment.
 * - Government employees: fully exempt (10(10)(i)); payout itself capped at ₹25,00,000.
 * - Private / PSU: exempt up to the lifetime ₹20,00,000 ceiling, reduced by any
 *   gratuity exemption claimed earlier in the career.
 */
export function computeTax({
  amount = 0,
  isGovernment = false,
  priorClaimed = 0,
} = {}) {
  const gratuity = Math.max(0, amount || 0);

  if (isGovernment) {
    return {
      exempt: gratuity,
      taxable: 0,
      claimed: 0,
      remainingLimit: STATUTORY_CEILING,
      fullyExempt: true,
    };
  }

  const claimed = clamp(Math.round(priorClaimed || 0), 0, STATUTORY_CEILING);
  const remainingLimit = STATUTORY_CEILING - claimed;
  const exempt = Math.min(gratuity, remainingLimit);
  return {
    exempt,
    taxable: gratuity - exempt,
    claimed,
    remainingLimit,
    fullyExempt: false,
  };
}

/* ------------------------------------------------------------------ */
/* Projection                                                          */
/* ------------------------------------------------------------------ */

/**
 * Projected gratuity (and its exempt/taxable split) at 5/10/15/20/25/30 years
 * of service at the current inputs. `crosses` marks the first milestone whose
 * payout exceeds the remaining tax-free limit.
 */
export function projectGratuity(input = {}) {
  const threshold = input.isGovernment
    ? null
    : Math.max(
        0,
        STATUTORY_CEILING -
          clamp(Math.round(input.priorClaimed || 0), 0, STATUTORY_CEILING),
      );

  let crossed = false;
  const rows = PROJECTION_MILESTONES.map((years) => {
    const { amount } = computeGratuity({ ...input, years, months: 0 });
    const tax = computeTax({
      amount,
      isGovernment: input.isGovernment,
      priorClaimed: input.priorClaimed,
    });
    const crosses =
      threshold !== null && !crossed && amount > 0 && amount > threshold;
    if (crosses) crossed = true;
    return {
      years,
      gratuity: amount,
      exempt: tax.exempt,
      taxable: tax.taxable,
      crosses,
    };
  });

  const scaleMax = Math.max(...rows.map((r) => r.gratuity), threshold ?? 0, 1);
  return { rows, threshold, scaleMax };
}

/* ------------------------------------------------------------------ */
/* Formatting — Indian numbering system, Lakhs / Crores                */
/* ------------------------------------------------------------------ */

/** en-IN style grouping (12,50,000) without an ICU dependency. */
export function formatIndianNumber(value) {
  const n = Math.round(Math.abs(value || 0));
  const sign = value < 0 ? '-' : '';
  const digits = String(n);
  if (digits.length <= 3) return `${sign}${digits}`;
  const last3 = digits.slice(-3);
  const rest = digits.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return `${sign}${rest},${last3}`;
}

export function formatINR(value) {
  return `₹${formatIndianNumber(value)}`;
}

export function formatCompactINR(value) {
  const n = Math.max(0, value || 0);
  if (n >= 10000000) return `₹${(n / 10000000).toFixed(2)} Crores`;
  if (n >= 100000) return `₹${(n / 100000).toFixed(2)} Lakhs`;
  if (n >= 1000) return `₹${(n / 1000).toFixed(1)}K`;
  return `₹${formatIndianNumber(n)}`;
}

export function formatTenure(years, months) {
  const y = Math.max(0, Math.floor(years || 0));
  const m = Math.max(0, Math.floor(months || 0));
  return `${y} ${y === 1 ? 'year' : 'years'} ${m} ${m === 1 ? 'month' : 'months'}`;
}
