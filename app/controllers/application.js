import Controller from '@ember/controller';
import { tracked } from '@glimmer/tracking';

/**
 * Application controller — mirrors the query params declared on the route.
 * Values are hydrated into the calculator service (see routes/application.js);
 * ongoing URL updates are written by the service itself.
 */
export default class ApplicationController extends Controller {
  queryParams = [
    'salary',
    'years',
    'months',
    'mode',
    'gov',
    'waive',
    'prior',
    'num',
    'den',
    'exact',
  ];

  @tracked salary = null;
  @tracked years = null;
  @tracked months = null;
  @tracked mode = 'act';
  // null defaults keep these untyped: raw ?gov=1 / ?waive=true strings reach the
  // service's tolerant parser untouched (a boolean default would coerce them).
  @tracked gov = null;
  @tracked waive = null;
  @tracked prior = null;
  @tracked num = null;
  @tracked den = null;
  @tracked exact = null;
}
