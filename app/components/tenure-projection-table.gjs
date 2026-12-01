import Component from '@glimmer/component';
import { service } from '@ember/service';
import {
  formatINR,
  formatCompactINR,
} from 'gratuity-calculator/utils/gratuity';

const CHART_WIDTH = 640;
const TOP_PAD = 22; // reserved strip so the cap label never collides with bars
const LEFT = 88; // area for year labels
const RIGHT = 96; // area for amount labels
const PITCH = 34; // vertical space per bar
const BAR_HEIGHT = 20;
const AREA_WIDTH = CHART_WIDTH - LEFT - RIGHT;

export default class TenureProjectionTable extends Component {
  @service('gratuity-calculator') calculator;

  get model() {
    return this.calculator.projection; // { rows, threshold, scaleMax }
  }

  get bars() {
    return this.model.rows.map((row, idx) => {
      const rowTop = TOP_PAD + idx * PITCH;
      return {
        ...row,
        rowTop,
        labelY: rowTop + BAR_HEIGHT / 2 + 4,
        barY: rowTop,
        width: Math.max(
          2,
          Math.round((row.gratuity / this.model.scaleMax) * AREA_WIDTH),
        ),
        cls: row.crosses ? 'bar-over' : 'bar-under',
        compact: formatCompactINR(row.gratuity),
        title: `${row.years} years of service — ${formatINR(row.gratuity)}`,
      };
    });
  }

  get chartHeight() {
    return TOP_PAD + this.model.rows.length * PITCH + 6;
  }

  get leftX() {
    return LEFT;
  }

  get areaWidth() {
    return AREA_WIDTH;
  }

  get limitX() {
    const t = this.model.threshold;
    if (t == null) return null;
    return (
      LEFT +
      Math.max(
        0,
        Math.min(
          AREA_WIDTH,
          Math.round((t / this.model.scaleMax) * AREA_WIDTH),
        ),
      )
    );
  }

  get limitLabelX() {
    // keep the label inside the canvas, flipped to the roomier side of the line
    return this.limitX > CHART_WIDTH / 2 ? this.limitX - 8 : this.limitX + 8;
  }

  get limitLabelAnchor() {
    return this.limitX > CHART_WIDTH / 2 ? 'end' : 'start';
  }

  get limitLabel() {
    return this.model.threshold == null
      ? ''
      : `Cap ${formatCompactINR(this.model.threshold)}`;
  }

  get salaryLabel() {
    return formatINR(this.calculator.salary);
  }

  <template>
    <section class="panel">
      <header class="panel-head">
        <h2 class="panel-title">Tenure Projection</h2>
        <span class="panel-aside">at
          {{this.salaryLabel}}/month ·
          {{this.calculator.ruleLabel}}</span>
      </header>

      <div class="proj-chart-wrap">
        <svg
          class="proj-chart"
          viewBox="0 0 640 {{this.chartHeight}}"
          role="img"
          aria-label="Projected gratuity at 5, 10, 15, 20, 25 and 30 years of service"
        >
          {{#each this.bars as |bar|}}
            <g>
              <title>{{bar.title}}</title>
              <text class="axis-label" x="10" y={{bar.labelY}}>{{bar.years}}
                yrs</text>
              <rect
                x={{this.leftX}}
                y={{bar.barY}}
                width={{this.areaWidth}}
                height="20"
                rx="5"
                class="bar-bg"
              />
              <rect
                x={{this.leftX}}
                y={{bar.barY}}
                width={{bar.width}}
                height="20"
                rx="5"
                class={{bar.cls}}
              />
              <text
                class="bar-amount"
                x="630"
                y={{bar.labelY}}
                text-anchor="end"
              >{{bar.compact}}</text>
            </g>
          {{/each}}
          {{#if this.limitX}}
            <line
              x1={{this.limitX}}
              x2={{this.limitX}}
              y1="4"
              y2={{this.chartHeight}}
              class="limit-line"
            />
            <text
              class="limit-text"
              x={{this.limitLabelX}}
              y="14"
              text-anchor={{this.limitLabelAnchor}}
            >{{this.limitLabel}}</text>
          {{/if}}
        </svg>
      </div>

      <div class="proj-table-wrap">
        <table class="proj-table">
          <thead>
            <tr>
              <th scope="col">Service</th>
              <th scope="col">Gratuity</th>
              <th scope="col">Exempt</th>
              <th scope="col">Taxable</th>
            </tr>
          </thead>
          <tbody>
            {{#each this.model.rows as |row|}}
              <tr class="{{if row.crosses 'row-cross'}}">
                <td>{{row.years}} years</td>
                <td class="num">
                  {{formatINR row.gratuity}}
                  {{#if row.crosses}}<span class="cross-tag">▲ crosses cap</span>{{/if}}
                </td>
                <td class="num exempt">{{formatINR row.exempt}}</td>
                <td class="num taxable">{{formatINR row.taxable}}</td>
              </tr>
            {{/each}}
          </tbody>
        </table>
      </div>

      {{#if this.calculator.isGovernment}}
        <p class="field-hint">
          Government employee — fully exempt at every tenure, so the ₹20,00,000
          cap marker is not applicable.
        </p>
      {{else}}
        <p class="field-hint">
          Amber bar &amp; row mark the first milestone where the payout crosses
          the remaining tax-free limit (₹20,00,000 lifetime cap, minus any prior
          exemption claimed).
        </p>
      {{/if}}
    </section>
  </template>
}
