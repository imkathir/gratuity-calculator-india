export default {
  extends: ['stylelint-config-standard'],
  rules: {
    // Range-slider thumb styling genuinely requires -webkit-appearance / -moz-appearance.
    'property-no-vendor-prefix': null,
  },
};
