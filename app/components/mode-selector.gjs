import Component from '@glimmer/component';
import { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { on } from '@ember/modifier';
import { fn } from '@ember/helper';

const MODE_OPTIONS = [
  {
    id: 'act',
    tag: '15/26',
    title: 'Covered under Gratuity Act',
    note: 'Payment of Gratuity Act, 1972 — formula uses Basic + DA, fractions over 6 months round up',
  },
  {
    id: 'non-act',
    tag: '15/30',
    title: 'Not Covered under Act',
    note: 'Contract staff & establishments outside the Act — completed full years only',
  },
  {
    id: 'custom',
    tag: 'n/d',
    title: 'Custom / International',
    note: 'Set your own days ratio (e.g. 21/30 UAE Labour Law) and tenure style',
  },
];

export default class ModeSelector extends Component {
  @service('gratuity-calculator') calculator;

  @tracked customError = '';

  get options() {
    return MODE_OPTIONS.map((option) => ({
      ...option,
      active: option.id === this.calculator.mode,
    }));
  }

  get isCustom() {
    return this.calculator.mode === 'custom';
  }

  @action
  pick(id) {
    this.calculator.setFields({ mode: id });
  }

  @action
  setRatio(numerator, denominator) {
    this.calculator.setFields({
      customNumerator: numerator,
      customDenominator: denominator,
    });
  }

  @action
  setNumerator(event) {
    this.calculator.setFields({ customNumerator: event.target.value });
  }

  @action
  setDenominator(event) {
    this.calculator.setFields({ customDenominator: event.target.value });
  }

  @action
  toggleExact(event) {
    this.calculator.setFields({ exactTenure: event.target.checked });
  }

  <template>
    <section class="panel">
      <h2 class="panel-title">Calculation Rule</h2>
      <div
        class="mode-grid"
        role="group"
        aria-label="Gratuity calculation rule"
      >
        {{#each this.options as |opt|}}
          <button
            type="button"
            class="mode-card {{if opt.active 'is-active'}}"
            aria-pressed={{opt.active}}
            {{on "click" (fn this.pick opt.id)}}
          >
            <span class="mode-tag">{{opt.tag}}</span>
            <span class="mode-title">{{opt.title}}</span>
            <span class="mode-note">{{opt.note}}</span>
          </button>
        {{/each}}
      </div>

      {{#if this.isCustom}}
        <div class="custom-controls">
          <div class="field-inline">
            <label class="field-label" for="custom-num">Days payable</label>
            <input
              id="custom-num"
              class="num-field"
              type="number"
              min="1"
              max="60"
              value={{this.calculator.customNumerator}}
              {{on "change" this.setNumerator}}
            />
          </div>
          <span class="ratio-slash">/</span>
          <div class="field-inline">
            <label class="field-label" for="custom-den">Days per year</label>
            <input
              id="custom-den"
              class="num-field"
              type="number"
              min="1"
              max="60"
              value={{this.calculator.customDenominator}}
              {{on "change" this.setDenominator}}
            />
          </div>
          <div class="chips chips-flush">
            <button
              type="button"
              class="chip"
              {{on "click" (fn this.setRatio 21 30)}}
            >21/30 · UAE</button>
            <button
              type="button"
              class="chip"
              {{on "click" (fn this.setRatio 30 30)}}
            >30/30 · Full month</button>
            <button
              type="button"
              class="chip"
              {{on "click" (fn this.setRatio 15 26)}}
            >15/26 · India</button>
          </div>
        </div>
        <label class="check-row">
          <input
            type="checkbox"
            checked={{this.calculator.exactTenure}}
            {{on "change" this.toggleExact}}
          />
          <span>
            Count partial months pro-rata (exact tenure)
            <span class="check-hint">Off = completed full years only, e.g. 6y 7m
              counts as 6</span>
          </span>
        </label>
      {{/if}}
    </section>
  </template>
}
