import Component from '@glimmer/component';
import { service } from '@ember/service';
import { action } from '@ember/object';
import { on } from '@ember/modifier';
import { fn } from '@ember/helper';
import { formatTenure } from 'gratuity-calculator/utils/gratuity';

export default class TenureSelector extends Component {
  @service('gratuity-calculator') calculator;

  @action
  setYears(event) {
    this.calculator.setFields({ years: event.target.value });
  }

  @action
  setMonths(event) {
    this.calculator.setFields({ months: event.target.value });
  }

  @action
  bumpYears(delta) {
    this.calculator.setFields({ years: this.calculator.years + delta });
  }

  @action
  bumpMonths(delta) {
    this.calculator.setFields({ months: this.calculator.months + delta });
  }

  <template>
    <section class="panel">
      <header class="panel-head">
        <h2 class="panel-title">Length of Service</h2>
        <span class="panel-aside">{{formatTenure
            this.calculator.years
            this.calculator.months
          }}</span>
      </header>

      <div class="stepper-row">
        <label class="field-label" for="years-input">Years</label>
        <div class="stepper">
          <button
            type="button"
            aria-label="Decrease years"
            {{on "click" (fn this.bumpYears -1)}}
          >−</button>
          <input
            id="years-input"
            type="number"
            min="0"
            max="40"
            value={{this.calculator.years}}
            {{on "change" this.setYears}}
          />
          <button
            type="button"
            aria-label="Increase years"
            {{on "click" (fn this.bumpYears 1)}}
          >+</button>
        </div>
        <input
          class="slider"
          type="range"
          min="0"
          max="40"
          step="1"
          value={{this.calculator.years}}
          aria-label="Years of service slider"
          {{on "input" this.setYears}}
        />
      </div>

      <div class="stepper-row">
        <label class="field-label" for="months-input">Months</label>
        <div class="stepper">
          <button
            type="button"
            aria-label="Decrease months"
            {{on "click" (fn this.bumpMonths -1)}}
          >−</button>
          <input
            id="months-input"
            type="number"
            min="0"
            max="11"
            value={{this.calculator.months}}
            {{on "change" this.setMonths}}
          />
          <button
            type="button"
            aria-label="Increase months"
            {{on "click" (fn this.bumpMonths 1)}}
          >+</button>
        </div>
        <input
          class="slider"
          type="range"
          min="0"
          max="11"
          step="1"
          value={{this.calculator.months}}
          aria-label="Months of service slider"
          {{on "input" this.setMonths}}
        />
      </div>

      <div class="tenure-summary">
        <div class="summary-item">
          <span class="summary-label">Actual tenure</span>
          <span class="summary-value">{{formatTenure
              this.calculator.years
              this.calculator.months
            }}</span>
        </div>
        <div class="summary-item">
          <span class="summary-label">Effective counted years</span>
          <span
            class="summary-value"
          >{{this.calculator.countedYearsLabel}}</span>
          <span class="summary-note">{{this.calculator.countingNote}}</span>
        </div>
      </div>
    </section>
  </template>
}
