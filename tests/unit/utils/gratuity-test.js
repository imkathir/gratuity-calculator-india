import { module, test } from 'qunit';
import {
  MODES,
  STATUTORY_CEILING,
  roundActYears,
  roundNonActYears,
  exactTenureYears,
  effectiveYears,
  computeGratuity,
  computeTax,
  computeEligibility,
  projectGratuity,
  formatINR,
  formatCompactINR,
  formatTenure,
} from 'gratuity-calculator/utils/gratuity';

module('Unit | Utility | gratuity (India)', function () {
  /* ---------------------------------------------------------- 15/26 rounding */

  test('15/26 rule — fractions over 6 months round up, 6 months or less round down', function (assert) {
    assert.strictEqual(
      roundActYears(6, 7),
      7,
      '6y 7m → 7 (edge: > 6 months rounds up)',
    );
    assert.strictEqual(
      roundActYears(6, 6),
      6,
      '6y 6m → 6 (exactly 6 months rounds down)',
    );
    assert.strictEqual(roundActYears(6, 5), 6, '6y 5m → 6');
    assert.strictEqual(roundActYears(9, 11), 10, '9y 11m → 10');
    assert.strictEqual(
      roundActYears(4, 8),
      5,
      '4y 8m counts as 5 years (eligibility edge)',
    );
    assert.strictEqual(roundActYears(0, 0), 0, 'no service → 0');
    assert.strictEqual(roundActYears(-1, 3), 0, 'negative years clamped to 0');
  });

  test('effectiveYears selects the right counting strategy per mode', function (assert) {
    assert.strictEqual(
      effectiveYears({ mode: MODES.ACT, years: 6, months: 7 }),
      7,
    );
    assert.strictEqual(
      effectiveYears({ mode: MODES.NON_ACT, years: 6, months: 7 }),
      6,
      'non-act ignores partial months',
    );
    assert.strictEqual(
      effectiveYears({
        mode: MODES.CUSTOM,
        years: 6,
        months: 7,
        exactTenure: true,
      }),
      6 + 7 / 12,
      'custom exact tenure is pro-rata',
    );
    assert.strictEqual(exactTenureYears(5, 6), 5.5);
  });

  /* ----------------------------------------------------------- 15/26 formula */

  test('15/26 classic gratuity with the 7-month rounding edge case', function (assert) {
    const result = computeGratuity({
      salary: 60000,
      years: 6,
      months: 7,
      mode: MODES.ACT,
    });
    assert.strictEqual(result.countedYears, 7, '6y 7m counts as 7 full years');
    assert.strictEqual(
      result.amount,
      242308,
      '₹60,000 × 15/26 × 7 = ₹2,42,307.69 → ₹2,42,308',
    );
    assert.strictEqual(result.numerator, 15);
    assert.strictEqual(result.denominator, 26);
  });

  /* ------------------------------------------------------------ 15/30 floor */

  test('15/30 rule floors to completed full years and ignores partial months', function (assert) {
    assert.strictEqual(roundNonActYears(9), 9);
    const result = computeGratuity({
      salary: 50000,
      years: 9,
      months: 11,
      mode: MODES.NON_ACT,
    });
    assert.strictEqual(result.countedYears, 9, '11 extra months are ignored');
    assert.strictEqual(
      result.amount,
      225000,
      '₹50,000 × 15/30 × 9 = ₹2,25,000',
    );
  });

  /* -------------------------------------------------------------- custom mode */

  test('custom / international ratios (21/30 UAE, 30/30 full month, exact pro-rata)', function (assert) {
    const uae = computeGratuity({
      salary: 30000,
      years: 5,
      months: 0,
      mode: MODES.CUSTOM,
      customNumerator: 21,
      customDenominator: 30,
    });
    assert.strictEqual(
      uae.amount,
      105000,
      '₹30,000 × 21/30 × 5 = ₹1,05,000 (UAE preset)',
    );

    const fullMonth = computeGratuity({
      salary: 30000,
      years: 4,
      months: 0,
      mode: MODES.CUSTOM,
      customNumerator: 30,
      customDenominator: 30,
    });
    assert.strictEqual(
      fullMonth.amount,
      120000,
      '30/30 pays a full month per year',
    );

    const exact = computeGratuity({
      salary: 30000,
      years: 5,
      months: 6,
      mode: MODES.CUSTOM,
      customNumerator: 21,
      customDenominator: 30,
      exactTenure: true,
    });
    assert.strictEqual(exact.countedYears, 5.5, 'exact pro-rata tenure');
    assert.strictEqual(
      exact.amount,
      115500,
      '₹30,000 × 21/30 × 5.5 = ₹1,15,500',
    );
  });

  /* ------------------------------------------------------------ ₹20L tax cap */

  test('₹20,00,000 lifetime tax cap splits exempt vs taxable', function (assert) {
    const over = computeTax({ amount: 2400000 });
    assert.strictEqual(over.exempt, 2000000, 'capped at the ₹20L ceiling');
    assert.strictEqual(over.taxable, 400000, 'excess is taxable gratuity');

    const under = computeTax({ amount: 1250000 });
    assert.strictEqual(under.exempt, 1250000);
    assert.strictEqual(under.taxable, 0);

    const withPrior = computeTax({ amount: 2400000, priorClaimed: 500000 });
    assert.strictEqual(
      withPrior.remainingLimit,
      1500000,
      'prior claims reduce the ceiling',
    );
    assert.strictEqual(withPrior.exempt, 1500000);
    assert.strictEqual(withPrior.taxable, 900000);

    const priorExhausted = computeTax({
      amount: 300000,
      priorClaimed: 2500000,
    });
    assert.strictEqual(
      priorExhausted.remainingLimit,
      0,
      'claims beyond ₹20L clamp to zero',
    );
    assert.strictEqual(priorExhausted.exempt, 0);
    assert.strictEqual(priorExhausted.taxable, 300000);
  });

  /* ------------------------------------------------------ govt 100% exemption */

  test('Government employees are 100% tax-exempt', function (assert) {
    const tax = computeTax({ amount: 3200000, isGovernment: true });
    assert.strictEqual(
      tax.exempt,
      3200000,
      'entire payout exempt u/s 10(10)(i)',
    );
    assert.strictEqual(tax.taxable, 0);
    assert.true(tax.fullyExempt);
    assert.strictEqual(
      computeTax({ amount: 1000000, isGovernment: true, priorClaimed: 900000 })
        .exempt,
      1000000,
      'prior-claim reductions do not apply to government employees',
    );
  });

  /* ------------------------------------------------------------- eligibility */

  test('5-year eligibility uses counted tenure, reports remaining time, and honours waiver', function (assert) {
    assert.true(
      computeEligibility({ years: 6, months: 0, countedYears: 6 }).eligible,
      '6 years is eligible',
    );
    assert.true(
      computeEligibility({ years: 4, months: 8, countedYears: 5 }).eligible,
      '4y 8m counts as 5 under 15/26 rounding → eligible',
    );
    const short = computeEligibility({ years: 4, months: 7, countedYears: 4 });
    assert.false(short.eligible);
    assert.strictEqual(short.remainingMonths, 5, '60 − 55 months');
    assert.strictEqual(short.remainingLabel, '0 years 5 months');
    assert.true(
      computeEligibility({ years: 1, months: 2, countedYears: 1, waived: true })
        .eligible,
      'waiver (death/disablement/fixed-term) marks eligible immediately',
    );
    assert.strictEqual(formatTenure(1, 1), '1 year 1 month');
  });

  /* ------------------------------------------------------------- projection */

  test('projection flags the first milestone crossing the tax-free cap', function (assert) {
    const { rows, threshold } = projectGratuity({
      salary: 150000,
      years: 0,
      months: 0,
      mode: MODES.ACT,
      priorClaimed: 0,
    });
    assert.strictEqual(threshold, STATUTORY_CEILING);
    assert.strictEqual(rows.length, 6);
    assert.strictEqual(rows[0].gratuity, 432692, '5y: ₹1,50,000 × 15/26 × 5');
    assert.false(rows[3].crosses, '20y: ₹17,30,769 stays under ₹20L');
    assert.true(rows[4].crosses, '25y: ₹21,63,462 crosses ₹20L first');
    assert.false(rows[5].crosses, 'only the FIRST crossing is flagged');
    assert.strictEqual(
      rows[5].taxable,
      596154,
      '30y: ₹25,96,154 − ₹20,00,000 taxable',
    );

    const gov = projectGratuity({ salary: 150000, isGovernment: true });
    assert.strictEqual(
      gov.threshold,
      null,
      'no cap threshold for government employees',
    );
    assert.true(gov.rows.every((r) => !r.crosses && r.taxable === 0));
  });

  /* ------------------------------------------------------------- formatting */

  test('formatting — Indian numbering system & Lakhs/Crores', function (assert) {
    assert.strictEqual(
      formatINR(1250000),
      '₹12,50,000',
      'en-IN grouping 12,50,000',
    );
    assert.strictEqual(
      formatINR(242307.69),
      '₹2,42,308',
      'rounds to the nearest rupee',
    );
    assert.strictEqual(formatINR(0), '₹0');
    assert.strictEqual(formatINR(150), '₹150');
    assert.strictEqual(formatCompactINR(1250000), '₹12.50 Lakhs');
    assert.strictEqual(formatCompactINR(25000000), '₹2.50 Crores');
    assert.strictEqual(formatCompactINR(42000), '₹42.0K');
    assert.strictEqual(formatCompactINR(500), '₹500');
  });
});
