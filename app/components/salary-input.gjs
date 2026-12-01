import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { service } from '@ember/service';
import { on } from '@ember/modifier';
import { fn } from '@ember/helper';
import {
  formatINR,
  formatCompactINR,
  formatIndianNumber,
} from 'gratuity-calculator/utils/gratuity';

const MIN = 5000;
const MAX = 1000000;

const PRESETS = [
  { label: '₹30k', value: 30000 },
  { label: '₹60k', value: 60000 },
  { label: '₹1L', value: 100000 },
  { label: '₹2L', value: 200000 },
];

export default class SalaryInput extends Component {
  @service('gratuity-calculator') calculator;

  /** Local text state so typing (incl. commas) stays smooth while editing. */
  @tracked textValue;

  constructor(owner, args) {
    super(owner, args);
    this.textValue = formatIndianNumber(this.calculator.salary);
  }

  get presets() {
    return PRESETS.map((preset) => ({
      ...preset,
      active: this.calculator.salary === preset.value,
    }));
  }

  @action
  onSlider(event) {
    this.calculator.setFields({ salary: Number(event.target.value) });
    this.textValue = formatIndianNumber(this.calculator.salary);
  }

  @action
  onTextInput(event) {
    const raw = event.target.value;
    this.textValue = raw;
    const digits = raw.replace(/[^\d]/g, '');
    if (!digits) return;
    const n = Number(digits);
    if (n >= MIN && n <= MAX) {
      this.calculator.setFields({ salary: n });
    }
  }

  @action
  commitText() {
    this.textValue = formatIndianNumber(this.calculator.salary);
  }

  @action
  setPreset(value) {
    this.calculator.setFields({ salary: value });
    this.textValue = formatIndianNumber(value);
  }

  <template>
    <section class="panel">
      <header class="panel-head">
        <h2 class="panel-title">Monthly Basic + DA</h2>
        <span class="panel-aside">{{formatCompactINR
            this.calculator.salary
          }}</span>
      </header>

      <input
        class="slider"
        type="range"
        min="5000"
        max="1000000"
        step="1000"
        value={{this.calculator.salary}}
        aria-label="Monthly basic plus dearness allowance"
        {{on "input" this.onSlider}}
      />
      <div class="range-ends"><span>₹5,000</span><span>₹10,00,000</span></div>

      <div class="field-row">
        <label class="field-label" for="salary-amount">Exact amount</label>
        <div class="money-field">
          <span class="money-prefix">₹</span>
          <input
            id="salary-amount"
            type="text"
            inputmode="numeric"
            autocomplete="off"
            value={{this.textValue}}
            {{on "input" this.onTextInput}}
            {{on "blur" this.commitText}}
          />
        </div>
        <span class="field-hint">{{formatINR this.calculator.salary}}
          per month</span>
      </div>

      <div class="chips">
        {{#each this.presets as |preset|}}
          <button
            type="button"
            class="chip {{if preset.active 'is-active'}}"
            {{on "click" (fn this.setPreset preset.value)}}
          >{{preset.label}}</button>
        {{/each}}
      </div>
    </section>
  </template>
}
