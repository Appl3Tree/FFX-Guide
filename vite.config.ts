import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { firebaseAuthOrigin } from './src/lib/firebaseAuthDomain';

const EXPECTED_GUIDE_SLUG = 'ff10';

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const isDev = command === 'serve';
  const safeAuthOrigin = firebaseAuthOrigin(env.VITE_FIREBASE_AUTH_DOMAIN ?? '');
  const configuredSlug = (env.VITE_GUIDE_SLUG ?? EXPECTED_GUIDE_SLUG).trim();
  const isFirebaseConfigured = Boolean(
    (env.VITE_FIREBASE_API_KEY ?? '').trim() &&
      safeAuthOrigin &&
      (env.VITE_FIREBASE_PROJECT_ID ?? '').trim() &&
      (env.VITE_FIREBASE_APP_ID ?? '').trim() &&
      configuredSlug === EXPECTED_GUIDE_SLUG,
  );
  const styleSrc = isDev ? "'self' 'unsafe-inline'" : "'self'";
  const csp = isFirebaseConfigured
    ? `default-src 'self'; script-src 'self' https://apis.google.com/js/api.js https://apis.google.com/_/scs/ https://www.google.com/recaptcha/ https://www.gstatic.com/recaptcha/; style-src ${styleSrc}; img-src 'self'; font-src 'self'; connect-src 'self' https://firestore.googleapis.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com ${safeAuthOrigin}; frame-src ${safeAuthOrigin} https://accounts.google.com https://www.google.com/recaptcha/; worker-src 'none'; object-src 'none'; base-uri 'self'; form-action 'self';`
    : `default-src 'self'; script-src 'self'; style-src ${styleSrc}; img-src 'self'; font-src 'self'; connect-src 'self'; frame-src 'none'; worker-src 'none'; object-src 'none'; base-uri 'self'; form-action 'self';`;

  return {
    plugins: [
      react(),
      {
        name: 'inject-scoped-firebase-csp',
        transformIndexHtml(html) {
          if (!html.includes('__CSP__')) {
            throw new Error('Missing __CSP__ placeholder in index.html');
          }
          return html.replace(/__CSP__/g, () => csp);
        },
      },
    ],
    base: '/FFX-Guide/',
    server: { hmr: false },
    build: {
      outDir: 'dist',
      assetsInlineLimit: 0,
      modulePreload: {
        resolveDependencies(_filename, deps) {
          return deps.filter(
            (dep) =>
              !dep.includes('firebase') &&
              !dep.includes('encyclopedia-bestiary') &&
              !dep.includes('encyclopedia-items') &&
              !dep.includes('encyclopedia-reference') &&
              !dep.includes('stat-max-bribe-planner'),
          );
        },
      },
      rollupOptions: {
        output: {
          manualChunks(id) {
            const normalized = id.replace(/\\/g, '/');
            if (
              normalized.includes('node_modules/react/') ||
              normalized.includes('node_modules/react-dom/') ||
              normalized.includes('node_modules/scheduler/')
            ) {
              return 'vendor';
            }
            if (
              normalized.includes('node_modules/firebase/') ||
              normalized.includes('node_modules/@firebase/')
            ) {
              return 'firebase';
            }
            if (normalized.includes('/src/data/bestiaryEncyclopedia.ts')) {
              return 'encyclopedia-bestiary';
            }
            if (normalized.includes('/src/data/itemsEncyclopedia.ts')) {
              return 'encyclopedia-items';
            }
            if (
              normalized.includes('/src/data/abilitiesAndStatuses.ts') ||
              normalized.includes('/src/data/autoAbilities.ts') ||
              normalized.includes('/src/data/blitzballEncyclopedia.ts')
            ) {
              return 'encyclopedia-reference';
            }
            if (normalized.includes('/src/data/statMaxAndBribePlanner.ts')) {
              return 'stat-max-bribe-planner';
            }
          },
        },
      },
    },
  };
});
