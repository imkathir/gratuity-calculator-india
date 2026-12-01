import Route from '@ember/routing/route';
import { service } from '@ember/service';

/**
 * Application route — declares the shareable query params
 * (?salary&years&months&mode&gov&waive&prior&num&den&exact) and hydrates the
 * calculator service from them on boot, so any calculation can be
 * bookmarked / shared without a backend.
 */
export default class ApplicationRoute extends Route {
  @service('gratuity-calculator') calculator;

  queryParams = {
    salary: { replace: true },
    years: { replace: true },
    months: { replace: true },
    mode: { replace: true },
    gov: { replace: true },
    waive: { replace: true },
    prior: { replace: true },
    num: { replace: true },
    den: { replace: true },
    exact: { replace: true },
  };

  model(params) {
    return params;
  }

  setupController(controller, model) {
    super.setupController(controller, model);
    this.calculator.hydrateFromParams(model);
  }
}
