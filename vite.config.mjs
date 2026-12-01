import { defineConfig } from 'vite';
import { extensions, classicEmberSupport, ember } from '@embroider/vite';
import { babel } from '@rollup/plugin-babel';

export default defineConfig({
  // Match Ember's rootURL when building for GitHub Pages sub-paths, e.g.
  //   EMBER_ROOT_URL=/gratuity-calculator/ npm run build
  // Falls back to '/' for the dev server and root deployments.
  base: process.env.EMBER_ROOT_URL || '/',
  plugins: [
    classicEmberSupport(),
    ember(),
    // extra plugins here
    babel({
      babelHelpers: 'runtime',
      extensions,
    }),
  ],
  server: {
    host: '0.0.0.0',
    port: 4200,
    // accept proxied preview hostnames (e.g. *.e2b.app)
    allowedHosts: true,
  },
});
